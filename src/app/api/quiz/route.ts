// src/app/api/quiz/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { loadState, saveState, fuseQuizIntoMemories, mergeMemories, type OnboardingQuiz } from "@/lib/memory";


export const runtime = "nodejs";


function validateQuiz(q: any): { ok: boolean; quiz?: OnboardingQuiz; err?: string } {
if (!q || typeof q !== "object") return { ok: false, err: "Invalid body" };
const quiz: OnboardingQuiz = {
name: typeof q.name === "string" ? q.name.slice(0, 80) : undefined,
age_band: q.age_band,
lang: q.lang,
mode: q.mode,
stressors: Array.isArray(q.stressors) ? q.stressors.slice(0, 8) : undefined,
study_pattern: q.study_pattern,
prefers_checkins: typeof q.prefers_checkins === "boolean" ? q.prefers_checkins : undefined,
goals: Array.isArray(q.goals) ? q.goals.slice(0, 6).map((g: any) => String(g).slice(0, 120)) : undefined,
custom_notes: typeof q.custom_notes === "string" ? q.custom_notes.slice(0, 300) : undefined,
};
return { ok: true, quiz };
}


export async function PUT(req: NextRequest) {
const body = await req.json().catch(() => ({}));
const userId = String(body.userId || "").trim();
if (!userId) return NextResponse.json({ ok: false, error: "userId required" }, { status: 400 });


const v = validateQuiz(body.quiz);
if (!v.ok) return NextResponse.json({ ok: false, error: v.err }, { status: 400 });


const state = await loadState(userId);
state.quiz = v.quiz!;


// fuse quiz → memories and merge
const fused = fuseQuizIntoMemories(state.quiz);
state.memories = mergeMemories(state.memories, fused);
await saveState(userId, state);


return NextResponse.json({ ok: true, quiz: state.quiz });
}