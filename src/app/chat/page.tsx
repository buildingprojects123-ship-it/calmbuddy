"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

// Types must match your API
type Msg = { role: "user" | "assistant"; text: string };

function getUserId() {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("cb.userId");
  if (!id) {
    id = "u_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("cb.userId", id);
  }
  return id;
}

export default function ChatPage() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("friend");
  const endRef = useRef<HTMLDivElement>(null);

  // Load chat from localStorage on mount (client only)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = JSON.parse(localStorage.getItem("cb.chat.thread") || "[]");
        setMsgs(saved);
      } catch {
        setMsgs([]);
      }
    }
  }, []);

  // Save chat to localStorage and scroll to bottom
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("cb.chat.thread", JSON.stringify(msgs));
    }
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  // Send message to API with full context
  async function handleSend() {
    if (!input.trim() || loading) return;
    const userId = getUserId();
    setMsgs((prevMsgs) => [...prevMsgs, { role: "user", text: input.trim() }]);
    setInput("");
    setLoading(true);

    const context = [...msgs, { role: "user", text: input.trim() }]
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
      .join("\n");

    try {
      const payload = {
        message: input.trim(),
        mode,
        userId, // <-- this is critical!
      };
      const res = await fetch("/api/chat", {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("AI error");
      const data = await res.json();
      setMsgs((m) => [
        ...m,
        { role: "assistant", text: data.text || data.reply || "..." },
      ]);
    } catch (e) {
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          text: "Sorry, I couldn't connect to CalmBuddy right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setMsgs([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("cb.chat.thread");
    }
  }

  // Responsive styles for mobile
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-emerald-50 via-white to-emerald-100 transition-colors">
      {/* Top Bar - Optimized for mobile */}
      <nav className="w-full max-w-xl mx-auto flex items-center justify-between px-2 py-1 mt-2 mb-2 rounded-2xl shadow bg-white/80 backdrop-blur border border-emerald-100
        sm:px-4 sm:py-3 sm:mt-6 sm:mb-2">
        <Link href="/" className="flex items-center gap-2 sm:gap-3">
          <div className="rounded-full bg-emerald-500 text-white font-bold w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-lg sm:text-xl shadow">
            CB
          </div>
          <span className="text-base sm:text-xl font-extrabold text-emerald-700 leading-tight">
            CalmBuddy
            <br />
            <span className="text-xs sm:text-base font-bold">Chat</span>
          </span>
        </Link>
        <div className="flex gap-1 items-center">
          <NavBtn href="/voice" label="Voice" />
          {/* Mode Selector Dropdown */}
          <select
            className="rounded-xl border border-emerald-200 px-2 py-1 bg-white/90 text-emerald-700 font-semibold text-sm shadow transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            disabled={loading}
            style={{ minWidth: 70, cursor: "pointer" }}
            title="Select mode"
          >
            <option value="friend">Friend</option>
            <option value="mom">Mom</option>
            <option value="therapist">Therapist</option>
            <option value="gf">GF</option>
            <option value="bf">BF</option>
          </select>
        </div>
      </nav>

      {/* Chat Card */}
      <div className="w-full max-w-xl flex flex-col flex-1 rounded-3xl shadow-2xl bg-white/90 backdrop-blur border border-emerald-100
        mx-auto sm:mx-0"
        style={{ minHeight: "60vh" }}>
        {/* Chat area */}
        <div className="flex-1 overflow-y-auto px-1 py-2 sm:px-3 sm:py-4 space-y-2 sm:space-y-4">
          {msgs.length === 0 && (
            <div className="text-center text-emerald-400 text-sm sm:text-base mt-4 sm:mt-8">
              Start a conversation with CalmBuddy!
            </div>
          )}
          {msgs.map((m, i) => (
            <ChatBubble key={i} role={m.role} text={m.text} />
          ))}
          {loading && (
            <ChatBubble
              role="assistant"
              text={
                mode === "mom"
                  ? "Mom is replying…"
                  : mode === "gf"
                  ? "GF is replying…"
                  : mode === "bf"
                  ? "BF is replying…"
                  : mode === "therapist"
                  ? "Therapist is replying…"
                  : "Friend is replying…"
              }
              loading
            />
          )}
          <div ref={endRef} />
        </div>
        {/* Input bar */}
        <form
          className="sticky bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-emerald-100 px-1 py-1 sm:px-3 sm:py-2 flex gap-1 sm:gap-2 items-center"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="flex-1 rounded-xl border border-emerald-200 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white/80 text-emerald-900"
            placeholder="Type your message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoFocus
            disabled={loading}
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1 sm:px-4 sm:py-2 text-sm sm:text-base shadow transition disabled:opacity-60"
            disabled={!input.trim() || loading}
          >
            Send
          </button>
          <button
            type="button"
            className="rounded-xl border border-emerald-200 text-emerald-700 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base bg-white/70 hover:bg-emerald-50 transition"
            onClick={handleClear}
            title="Clear chat"
            disabled={loading}
          >
            🗑
          </button>
        </form>
      </div>
    </main>
  );
}

// Chat bubble component
function ChatBubble({
  role,
  text,
  loading,
}: {
  role: "user" | "assistant";
  text: string;
  loading?: boolean;
}) {
  const isUser = role === "user";
  return (
    <div
      className={`max-w-[90%] px-3 py-2 sm:px-5 sm:py-3 rounded-2xl shadow flex flex-col ${
        isUser
          ? "ml-auto bg-emerald-100 text-emerald-900 border border-emerald-100"
          : "mr-auto bg-white border border-emerald-100 text-emerald-700"
      }`}
      style={{
        opacity: loading ? 0.7 : 1,
        fontStyle: loading ? "italic" : "normal",
        fontFamily: "inherit",
        fontSize: "0.97rem",
      }}
    >
      <span className="text-sm sm:text-base">{text}</span>
    </div>
  );
}

// Navigation button component
function NavBtn({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-emerald-200 text-emerald-700 px-2 py-1 sm:px-3 sm:py-1 bg-white/70 hover:bg-emerald-50 transition font-semibold text-sm"
    >
      {label}
    </Link>
  );
}
