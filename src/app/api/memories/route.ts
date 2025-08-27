// src/app/api/memories/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { loadState, saveState } from "@/lib/memory";

export const runtime = "nodejs";

// GET: fetch memories and quiz for a user
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = (searchParams.get("userId") || "").trim();
  if (!userId)
    return NextResponse.json(
      { ok: false, error: "userId required" },
      { status: 400 }
    );
  const state = await loadState(userId);
  return NextResponse.json({
    ok: true,
    memories: state.memories,
    quiz: state.quiz,
  });
}

// POST: save/update onboarding quiz for a user
export async function POST(req: NextRequest) {
  try {
    const { userId, quiz } = await req.json();
    if (!userId)
      return NextResponse.json(
        { ok: false, error: "userId required" },
        { status: 400 }
      );
    if (!quiz || typeof quiz !== "object")
      return NextResponse.json(
        { ok: false, error: "quiz object required" },
        { status: 400 }
      );
    const state = await loadState(userId);
    state.quiz = quiz;
    await saveState(userId, state);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}

// DELETE: clear all memories for a user (does not clear quiz)
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = (searchParams.get("userId") || "").trim();
  if (!userId)
    return NextResponse.json(
      { ok: false, error: "userId required" },
      { status: 400 }
    );
  const state = await loadState(userId);
  state.memories = [];
  await saveState(userId, state);
  return NextResponse.json({ ok: true });
}