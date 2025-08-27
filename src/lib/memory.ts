// src/lib/memory.ts
export type MemoryItem = {
  key: string;
  value: string;
  confidence: number; // 0..1
  source: "model" | "user" | "quiz";
  ts: number;
};

export type ChatTurn = { role: "user" | "assistant"; content: string; ts: number };

export type StoredState = {
  history: ChatTurn[];
  memories: MemoryItem[];
  quiz?: OnboardingQuiz; // defined below
};

export type Mode = "friend" | "mom" | "monk" | "gf/bf";

export type OnboardingQuiz = {
  name?: string;
  age_band?: "<18" | "18-22" | "23-26" | "26+";
  lang?: "english" | "hinglish" | "hindi";
  mode?: Mode;
  stressors?: ("exams" | "family" | "loneliness" | "placements" | "hostel" | "sleep" | "health" | "financial")[];
  study_pattern?: "early" | "late" | "mixed" | "rarely";
  prefers_checkins?: boolean;
  goals?: string[]; // free text small list
  custom_notes?: string; // optional paragraph
};

const MAX_TURNS = 10;
export const STATE_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

const KV_URL = process.env.KV_REST_API_URL || "";
const KV_TOKEN = process.env.KV_REST_API_TOKEN || "";
const useKV = Boolean(KV_URL && KV_TOKEN);

const MEM = new Map<string, unknown>();
const k = (u: string) => `calmbuddy:state:${u}`;

export async function kvGet<T>(key: string): Promise<T | null> {
  if (!useKV) return (MEM.get(key) as T) || null;
  const res = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
    cache: "no-store",
  }).catch(() => null as any);
  if (!res || !res.ok) return null;
  const data = await res.json().catch(() => null);
  return (data?.result as T) ?? null;
}

export async function kvSet<T>(key: string, value: T, ttlSec?: number) {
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

export async function loadState(userId?: string): Promise<StoredState> {
  if (!userId) return { history: [], memories: [] };
  return (await kvGet<StoredState>(k(userId))) ?? { history: [], memories: [] };
}

export async function saveState(userId: string, state: StoredState) {
  if (!userId) return;
  // prune history
  if (state.history.length > 2 * MAX_TURNS) {
    state.history.splice(0, state.history.length - 2 * MAX_TURNS);
  }
  await kvSet(k(userId), state, STATE_TTL_SECONDS);
}

export function fuseQuizIntoMemories(q?: OnboardingQuiz): MemoryItem[] {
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

export function mergeMemories(base: MemoryItem[], incoming: MemoryItem[]): MemoryItem[] {
  const map = new Map<string, MemoryItem>();
  for (const m of base) map.set(m.key, m);
  for (const n of incoming) {
    const cur = map.get(n.key);
    if (!cur || n.confidence >= cur.confidence) map.set(n.key, n);
  }
  return Array.from(map.values());
}