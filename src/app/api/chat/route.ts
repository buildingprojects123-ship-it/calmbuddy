// src/app/api/chat/route.ts
import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";

/* =========================
   Types
   ========================= */

type Mode = "friend" | "mom" | "therapist" | "gf" | "bf";

type Optimized =
  | {
      brief?: string;
      steps?: string[];
      checkin_question?: string;
    }
  | null;

type Payload = {
  message: string;
  mode?: Mode;
  optimized?: boolean; // ONLY include a tiny plan when this is true
  userId?: string;
  context?: string; // optional per-message hint: "daily check-in", "couldn't sleep", etc.
};

type MemoryItem = {
  key: string;
  value: string;
  confidence: number; // 0..1
  source: "model" | "user" | "quiz";
  ts: number;
};

type ChatTurn = { role: "user" | "assistant"; content: string; ts: number };

type OnboardingQuiz = {
  name?: string;
  age_band?: "<18" | "18-22" | "23-26" | "26+";
  lang?: "english" | "hinglish" | "hindi";
  mode?: Mode;
  stressors?: (
    | "exams"
    | "family"
    | "loneliness"
    | "placements"
    | "hostel"
    | "sleep"
    | "health"
    | "financial"
  )[];
  study_pattern?: "early" | "late" | "mixed" | "rarely";
  prefers_checkins?: boolean;
  goals?: string[];
  custom_notes?: string;
};

type StoredState = {
  history: ChatTurn[];
  memories: MemoryItem[];
  quiz?: OnboardingQuiz;
};

/* =========================
   Config
   ========================= */

const MODE_TONES: Record<Mode, string> = {
  friend: "Tone: supportive best friend. Casual, gentle, Gen-Z friendly. 2–3 short sentences.",
  mom: "Tone: caring Indian mom. Warm, practical, reassuring. 2–3 short sentences.",
  therapist: "Tone: calm therapist. Professional, validating, supportive. 2–3 short sentences.",
  gf: "Tone: caring girlfriend. Romantic, affectionate, supportive. 2–3 short sentences.",
  bf: "Tone: caring boyfriend. Warm, encouraging, supportive. 2–3 short sentences.",
};

const SYS_SHARED = `
You are CalmBuddy, a supportive AI buddy for Indian students.

Default behavior (very important):
- Listening > fixing. First reflect the feeling in your own words, validate it, then ask ONE gentle, open question.
- Keep replies SHORT (2–3 sentences). No bullet lists, no step-by-step, no big advice dump by default.
- Be India-aware (exams, hostel life, placements, family pressure).
- Safety: if there’s risk/crisis, briefly nudge to contact local help.

Only when a structured “plan” is explicitly requested (via the "optimized" flag), you may include a tiny plan object. Otherwise, avoid lists/steps and focus on feeling + one small question.
`.trim();

/* =========================
   Lightweight KV (Upstash or in-memory)
   ========================= */

const MAX_TURNS = 10;
const STATE_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

const KV_URL = process.env.KV_REST_API_URL || "";
const KV_TOKEN = process.env.KV_REST_API_TOKEN || "";
const useKV = Boolean(KV_URL && KV_TOKEN);

const MEM = new Map<string, unknown>();
const stateKey = (u: string) => `calmbuddy:state:${u}`;

async function kvGet<T>(key: string): Promise<T | null> {
  if (!useKV) return (MEM.get(key) as T) || null;
  const res = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
    cache: "no-store",
  }).catch(() => null as any);
  if (!res || !res.ok) return null;
  const data = await res.json().catch(() => null);
  return (data?.result as T) ?? null;
}

async function kvSet<T>(key: string, value: T, ttlSec?: number) {
  if (!useKV) {
    MEM.set(key, value);
    return;
  }
  await fetch(`${KV_URL}/set/${encodeURIComponent(key)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ value, ...(ttlSec ? { ex: ttlSec } : {}) }),
  }).catch(() => {});
}

async function loadState(userId?: string): Promise<StoredState> {
  if (!userId) return { history: [], memories: [] };
  return (await kvGet<StoredState>(stateKey(userId))) ?? { history: [], memories: [] };
}

async function saveState(userId: string, state: StoredState) {
  if (!userId) return;
  // prune history
  if (state.history.length > 2 * MAX_TURNS) {
    state.history.splice(0, state.history.length - 2 * MAX_TURNS);
  }
  await kvSet(stateKey(userId), state, STATE_TTL_SECONDS);
}

/* =========================
   Quiz → Memory fusion
   ========================= */

function fuseQuizIntoMemories(q?: OnboardingQuiz): MemoryItem[] {
  if (!q) return [];
  const now = Date.now();
  const out: MemoryItem[] = [];
  const push = (key: string, value?: string | boolean | string[]) => {
    if (value === undefined || value === null) return;
    const v = Array.isArray(value) ? value.join(", ") : String(value);
    if (!v.trim()) return;
    out.push({ key, value: v.trim(), confidence: 0.95, source: "quiz", ts: now });
  };
  push("name", q.name);
  push("age_band", q.age_band);
  push("pref-lang", q.lang);
  push("pref-mode", q.mode);
  push("core-stressors", q.stressors);
  push("study-pattern", q.study_pattern);
  push("checkins", q.prefers_checkins);
  push("goals", q.goals);
  push("notes", q.custom_notes);
  return out;
}

function mergeMemories(base: MemoryItem[], incoming: MemoryItem[]): MemoryItem[] {
  const map = new Map<string, MemoryItem>();
  for (const m of base) map.set(m.key, m);
  for (const n of incoming) {
    const cur = map.get(n.key);
    if (!cur || n.confidence >= cur.confidence) map.set(n.key, n);
  }
  return Array.from(map.values());
}

/* =========================
   Prompt Builders
   ========================= */

function systemPrompt(mode: Mode, memories: MemoryItem[], quiz?: OnboardingQuiz) {
  const tone = MODE_TONES[mode];

  // Build a user description from quiz
  let userDesc = "";
  if (quiz) {
    userDesc =
      [
        quiz.name ? `Their name is ${quiz.name}.` : "",
        quiz.age_band ? `They are in the ${quiz.age_band} age group.` : "",
        quiz.lang ? `They prefer to speak in ${quiz.lang}.` : "",
        quiz.goals?.length ? `Their goals: ${quiz.goals.join(", ")}.` : "",
        quiz.stressors?.length ? `Their main stressors: ${quiz.stressors.join(", ")}.` : "",
        quiz.study_pattern ? `Study pattern: ${quiz.study_pattern}.` : "",
        quiz.prefers_checkins !== undefined
          ? `Prefers daily check-ins: ${quiz.prefers_checkins ? "yes" : "no"}.`
          : "",
        quiz.custom_notes ? `Notes: ${quiz.custom_notes}` : "",
      ]
        .filter(Boolean)
        .join(" ");
    if (userDesc) userDesc = `\n\n# User Description\n${userDesc}\n`;
  }

  const important = memories
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 8)
    .map((m) => `- ${m.key}: ${m.value}`)
    .join("\n");

  const memoryBlock = important
    ? `\n\n# Known, user-specific memories (stable facts)\n${important}\n`
    : "";

  return `${SYS_SHARED}\n\n${tone}${userDesc}${memoryBlock}`.trim();
}

function userPrompt(args: {
  message: string;
  wantOptimized: boolean;
  recentHistory: { role: "user" | "assistant"; content: string }[];
  context?: string;
}) {
  const { message, wantOptimized, recentHistory, context } = args;

  const thread = recentHistory
    .slice(-20)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  const contextBlock = context?.trim() ? `\n\n# Context\n${context.trim()}\n` : "";

  return `
# Conversation (recent)
${thread || "(no prior context)"}${contextBlock}
# New user message
"""${message}"""

Return STRICT JSON only (no prose outside JSON):
{
  "text": "<Reply in the specified tone. Keep replies natural, concise, and empathetic. Reflect the feeling, validate, and offer comfort. DO NOT end every reply with a question—most replies should be supportive statements. Only rarely ask a gentle question. Avoid lists, steps, or advice dumps.>",
  "optimized": ${
    wantOptimized
      ? `{
    "brief": "<1–2 line micro-plan summary>",
    "steps": ["Now: ...", "Today: ...", "This week: ..."],
    "checkin_question": "<short closing question>"
  }`
      : "null"
  }
}
`.trim();
}

/* =========================
   Groq helper (JSON responses)
   ========================= */

async function callGroqJSON(args: {
  apiKey: string;
  base: string;
  model: string;
  system: string;
  user: string;
  temperature?: number;
  max_tokens?: number;
}) {
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${args.apiKey}`,
      "Content-Type": "application/json",
    };
    const res = await fetch(`${args.base}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: args.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: args.system },
          { role: "user", content: args.user },
        ],
        temperature: args.temperature ?? 0.7,
        max_tokens: args.max_tokens ?? 500,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as any;
    return (data?.choices?.[0]?.message?.content as string) ?? null;
  } catch {
    return null;
  }
}

function safeParse<T = any>(str: string): T | null {
  try {
    return JSON.parse(str) as T;
  } catch {
    return null;
  }
}

/* =========================
   Local fallback
   ========================= */

function localReply(message: string, mode: Mode, wantOptimized: boolean) {
  const m = message.toLowerCase();
  const warmStart =
    mode === "mom"
      ? "I hear you, beta. That sounds heavy."
      : mode === "therapist"
      ? "I'm here for you, and I understand how tough this feels."
      : mode === "gf"
      ? "Hey love, I can feel how much this is weighing on you."
      : mode === "bf"
      ? "Hey, I’m here for you. You’re not alone."
      : "Totally get why that feels tough.";

  // Mostly statements, few gentle questions
  const endings = [
    "I'm here for you.",
    "It's okay to feel this way.",
    "Remember, you're not alone.",
    "I'm listening.",
    "Sending you a virtual hug.",
    "You did your best, and that's enough.",
    "Let yourself rest for a bit.",
    "You can always talk to me.",
    "I'm proud of you for sharing.",
    "You matter, and your feelings are valid.",
    // Only a couple gentle questions
    "Is there anything you'd like to share more?",
    "Would you like to talk about it a bit more?",
  ];
  const ending = endings[Math.floor(Math.random() * endings.length)];

  const text =
    `${warmStart} ` +
    (/(exam|test|jee|neet|paper|study)/.test(m)
      ? "Exams can be intense—your feelings make sense. " + ending
      : /(sleep|insomnia|tired|late night)/.test(m)
      ? "Running on low sleep is hard to carry. " + ending
      : /(family|parents|home|dad|mom|fight|argu)/.test(m)
      ? "Family stuff can feel extra heavy. " + ending
      : /(placement|interview|resume|cv|job|intern)/.test(m)
      ? "Placements bring pressure and uncertainty. " + ending
      : /(lonely|alone|homesick|hostel|no friends)/.test(m)
      ? "Feeling alone hurts—I’m here with you. " + ending
      : /(panic|anx|overwhelm|stressed|stress)/.test(m)
      ? "When it piles up, the body feels it first. " + ending
      : "Thanks for sharing this with me. " + ending);

  let optimized: Optimized = null;

  if (wantOptimized) {
    const steps = /(exam|test|jee|neet|paper|study)/.test(m)
      ? [
          "Now: 60-sec calm breathing + sip water",
          "Today: one 20-min sprint on the easiest sub-topic",
          "This week: 2 short sprints daily + brief review",
        ]
      : /(sleep|insomnia|tired|late night)/.test(m)
      ? [
          "Now: dim lights; phone off for 10 min",
          "Today: 5-min stretch + warm water before bed",
          "This week: sleep by 11; same wake time",
        ]
      : /(family|parents|home|dad|mom|fight|argu)/.test(m)
      ? [
          "Now: 60-sec box breathing; jot the main feeling",
          "Today: share 1 feeling + 1 small ask, calmly",
          "This week: 10-min walk after dinner to cool off",
        ]
      : /(placement|interview|resume|cv|job|intern)/.test(m)
      ? [
          "Now: open resume; tweak top 3 bullets",
          "Today: 1 mock Q or 15-min project review",
          "This week: apply to 2 roles; short mock",
        ]
      : [
          "Now: one calm breath + small reset",
          "Today: one tiny action on the smallest piece",
          "This week: 10-min check-ins on 3 days",
        ];

    optimized = {
      brief: "Tiny plan that keeps it gentle.",
      steps,
      checkin_question: "Want me to nudge you later to review?",
    };
  }

  return { text, optimized };
}

/* =========================
   Route
   ========================= */

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Partial<Payload>;

  const message = (body.message ?? "").toString().slice(0, 3000);
  const userId = (body.userId ?? "").toString().trim();
  const context = (body.context ?? "").toString();

  // prefer quiz default if not explicitly provided
  let mode: Mode = (body.mode as Mode) || "friend";
  const wantOptimized = Boolean(body.optimized);

  if (!message) {
    return NextResponse.json({
      text: "Could you say that again?",
      optimized: null,
      source: "local",
    });
  }

  // Groq-only provider config
  const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || "";
  const base = (process.env.OPENAI_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/+$/, "");
  const model = process.env.OPENAI_MODEL || "llama-3.3-70b-versatile";

  // load & prep state
  const state = await loadState(userId);

  // prefer mode from quiz if not provided
  if (state?.quiz?.mode && !body.mode) mode = state.quiz.mode;

  // fuse quiz → memories (idempotent)
  if (state.quiz) {
    state.memories = mergeMemories(state.memories, fuseQuizIntoMemories(state.quiz));
  }

  // push user turn
  state.history.push({ role: "user", content: message, ts: Date.now() });

  if (apiKey) {
    const tempByMode: Record<Mode, number> = {
      friend: 0.8,
      gf: 0.85,
      bf: 0.85,
      mom: 0.75,
      therapist: 0.7,
    };

    const json = await callGroqJSON({
      apiKey,
      base,
      model,
      system: systemPrompt(mode, state.memories, state.quiz),
      user: userPrompt({
        message,
        wantOptimized,
        recentHistory: state.history.map(({ role, content }) => ({ role, content })),
        context,
      }),
      temperature: tempByMode[mode],
      max_tokens: 500,
    });

    if (json) {
      const parsed = safeParse<{ text: string; optimized?: Optimized }>(json);
      if (parsed?.text) {
        state.history.push({ role: "assistant", content: parsed.text, ts: Date.now() });
        await saveState(userId, state);
        return NextResponse.json({
          text: parsed.text,
          optimized: wantOptimized ? parsed.optimized ?? null : null,
          source: "groq",
        });
      }
    }
    // fall through to local if provider fails or returns bad JSON
  }

  // LOCAL fallback
  const local = localReply(message, mode, wantOptimized);
  state.history.push({ role: "assistant", content: local.text, ts: Date.now() });
  await saveState(userId, state);
  return NextResponse.json({ ...local, source: "local" });
}
