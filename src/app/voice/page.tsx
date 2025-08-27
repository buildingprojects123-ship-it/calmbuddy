"use client";
import { useEffect, useRef, useState } from "react";
import { useCalmBuddy } from "@/hooks/useCalmBuddy";
import { useRouter } from "next/navigation";

type Msg = { role: "user" | "assistant"; text: string };

const MODES = [
  { key: "friend", label: "Friend" },
  { key: "mom", label: "Mom" },
  { key: "therapist", label: "Therapist" },
  { key: "gf", label: "Girlfriend" },
  { key: "bf", label: "Boyfriend" },
];

function useUserId() {
  const [uid, setUid] = useState<string>("");
  useEffect(() => {
    let id = localStorage.getItem("cb.uid");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("cb.uid", id);
    }
    setUid(id);
  }, []);
  return uid;
}

function Waveform({ active }: { active?: boolean }) {
  return (
    <span className="flex items-end gap-1 h-6">
      {[...Array(6)].map((_, i) => (
        <span
          key={i}
          className={`inline-block w-1 rounded bg-emerald-400 transition-all duration-300 ${active ? "animate-wave" : ""}`}
          style={{
            height: active ? `${8 + Math.random() * 16}px` : "8px",
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
      <style jsx>{`
        @keyframes wave {
          0%,
          100% {
            height: 8px;
          }
          50% {
            height: 24px;
          }
        }
        .animate-wave {
          animation: wave 1s infinite;
        }
      `}</style>
    </span>
  );
}

// Add this mapping for mode to voice preferences and settings
const MODE_VOICE_SETTINGS: Record<
  string,
  {
    preferredNames: string[];
    pitch: number;
    rate: number;
  }
> = {
  friend: {
    preferredNames: ["Google US English", "Microsoft Aria", "Google UK English Female", "Samantha", "Natural"],
    pitch: 1.1,
    rate: 1.0,
  },
  mom: {
    preferredNames: ["Google UK English Female", "Microsoft Zira", "Samantha", "Natural"],
    pitch: 1.2,
    rate: 0.97,
  },
  therapist: {
    preferredNames: ["Google US English", "Microsoft Aria", "Google UK English Male", "Daniel", "Natural"],
    pitch: 1.0,
    rate: 0.93,
  },
  gf: {
    preferredNames: ["Google UK English Female", "Microsoft Zira", "Samantha", "Natural"],
    pitch: 1.25,
    rate: 1.05,
  },
  bf: {
    preferredNames: ["Google UK English Male", "Microsoft Guy", "Daniel", "Natural"],
    pitch: 0.95,
    rate: 1.0,
  },
};

export default function VoicePage() {
  const userId = useUserId();
  const { send, loading } = useCalmBuddy(userId);
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("cb.voice.thread") || "[]");
    } catch {
      return [];
    }
  });
  const [lang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [mode, setMode] = useState("friend");
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [inputText, setInputText] = useState("");
  const [micActive, setMicActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const router = useRouter();

  const [replyLoading, setReplyLoading] = useState(false);
  const [replyText, setReplyText] = useState("");

  // Load voices and pick a better one
  useEffect(() => {
    function loadVoices() {
      const vs = window.speechSynthesis.getVoices();
      setVoices(vs);
      const settings = MODE_VOICE_SETTINGS[mode] || MODE_VOICE_SETTINGS["friend"];
      // Try to pick a preferred voice for the mode
      const preferred = vs.find(v =>
        settings.preferredNames.some(name =>
          v.name.toLowerCase().includes(name.toLowerCase())
        )
      );
      if (preferred) setVoiceIdx(vs.indexOf(preferred));
      else if (vs.length > 0) setVoiceIdx(0);
    }
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    // re-run when mode changes
  }, [mode]);

  useEffect(() => {
    localStorage.setItem("cb.voice.thread", JSON.stringify(msgs));
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  useEffect(() => {
    // Redirect to onboarding if not completed
    const onboard = localStorage.getItem("cb.onboard");
    if (!onboard) router.push("/onboard");
  }, [router]);

  // --- Speak logic with play/pause/stop ---
  function speak(text: string, idx: number) {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      if (voices[voiceIdx]) u.voice = voices[voiceIdx];
      // Comforting/natural settings per mode
      const settings = MODE_VOICE_SETTINGS[mode] || MODE_VOICE_SETTINGS["friend"];
      u.pitch = settings.pitch;
      u.rate = settings.rate;
      setSpeakingIdx(idx);
      setIsSpeaking(true);
      u.onend = () => {
        setSpeakingIdx(null);
        setIsSpeaking(false);
      };
      u.onpause = () => setIsSpeaking(false);
      u.onresume = () => setIsSpeaking(true);
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function stopSpeaking() {
    window.speechSynthesis.cancel();
    setSpeakingIdx(null);
    setIsSpeaking(false);
  }

  function pauseSpeaking() {
    window.speechSynthesis.pause();
    setIsSpeaking(false);
  }

  function resumeSpeaking() {
    window.speechSynthesis.resume();
    setIsSpeaking(true);
  }

  // Only call speak when a new assistant message is added (not streaming)
  useEffect(() => {
    if (
      !replyLoading &&
      msgs.length > 0 &&
      msgs[msgs.length - 1].role === "assistant"
    ) {
      speak(msgs[msgs.length - 1].text, msgs.length - 1);
    }
    // eslint-disable-next-line
  }, [msgs, replyLoading]);

  // Mic logic: tap to start/stop, append to inputText
  async function handleMicToggle() {
    if (micActive) {
      recognitionRef.current?.stop();
      setMicActive(false);
      setListening(false);
      setPartial("");
      return;
    }
    if (isProcessing) return;

    setMicError(null);
    setPartial("");
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setMicError("Speech Recognition not supported.");
      return;
    }
    const r = new SR();
    recognitionRef.current = r;
    r.lang = lang;
    r.continuous = false;
    r.interimResults = true;
    let transcript = "";
    r.onstart = () => {
      setMicActive(true);
      setListening(true);
      setPartial("");
    };
    r.onresult = (e: any) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          transcript += t;
        } else {
          setPartial(t);
        }
      }
      setInputText((prev) => (transcript ? prev + (prev ? " " : "") + transcript : prev));
    };
    r.onerror = () => {
      setMicActive(false);
      setListening(false);
      setMicError("Mic error or permission denied.");
      setIsProcessing(false);
    };
    r.onend = () => {
      setMicActive(false);
      setListening(false);
      setPartial("");
    };
    r.start();
  }

  // --- Handle sending and streaming reply visually only ---
  async function handleSend() {
    if (!inputText.trim()) return;
    setIsProcessing(true);
    setMsgs((m) => [...m, { role: "user", text: inputText.trim() }]);
    setReplyLoading(true);
    setReplyText("");
    try {
      const payload: any = {
        message: inputText.trim(),
        context: "voice-chat",
        mode,
      };
      const res = await send(payload).catch(() => null);
      let reply = res?.text || "Sorry, I glitched. Try again.";
      let words = reply.trim().split(/\s+/);
      let i = 0;
      function streamText() {
        if (i <= words.length) {
          setReplyText(words.slice(0, i).join(" "));
          i++;
          setTimeout(streamText, 60); // adjust speed for subtitle effect
        } else {
          setReplyLoading(false);
          setMsgs((m) => [...m, { role: "assistant", text: reply }]);
        }
      }
      streamText();
    } catch {
      setMsgs((m) => [
        ...m,
        { role: "assistant", text: "Sorry, I glitched. Try again." },
      ]);
      setReplyLoading(false);
    } finally {
      setIsProcessing(false);
      setInputText("");
    }
  }

  // --- UI ---
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-emerald-50 to-emerald-100 flex flex-col items-center">
      {/* Fixed Header at Top */}
      <header className="w-full fixed top-0 left-0 z-50 bg-white/90 border-b border-emerald-100 shadow-sm">
        <div className="max-w-2xl mx-auto flex items-center justify-between px-2 sm:px-4 py-2 sm:py-3">
          <div className="flex items-center gap-3">
            <a href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-xl group-hover:bg-emerald-700 transition">
                CB
              </div>
              <div>
                <div className="text-xl font-extrabold text-emerald-700 leading-tight group-hover:text-emerald-900 transition">CalmBuddy</div>
                <div className="text-emerald-700 font-semibold text-sm">Voice</div>
              </div>
            </a>
          </div>
          <div>
            <ModeDropdown mode={mode} setMode={setMode} />
          </div>
        </div>
      </header>

      {/* Spacer for fixed header */}
      <div className="h-[64px] w-full sm:h-[76px]" />

      {/* Main Card */}
      <div className="w-full max-w-full sm:max-w-2xl flex-1 flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-emerald-100 px-0 sm:px-6 py-0 sm:py-4 mb-0 sm:mb-6 min-h-[500px] sm:min-h-[600px]">
        {/* Chat area */}
        <div className="flex-1 overflow-y-auto px-2 sm:px-6 pt-2 sm:pt-4 pb-2" style={{ minHeight: 200 }}>
          <div className="flex flex-col gap-3">
            {msgs.length === 0 && !replyLoading && (
              <div className="text-center text-emerald-500 font-medium mt-10">
                Start a conversation with CalmBuddy!
              </div>
            )}
            {msgs.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`px-4 py-3 rounded-2xl max-w-[80%] text-base shadow
                    ${msg.role === "user"
                      ? "bg-emerald-50 text-emerald-900"
                      : "bg-slate-50 text-slate-800"}`}
                  style={{
                    borderTopRightRadius: msg.role === "user" ? 0 : undefined,
                    borderTopLeftRadius: msg.role === "assistant" ? 0 : undefined,
                  }}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {replyLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl max-w-[80%] text-base shadow bg-slate-50 text-slate-800 animate-pulse">
                  {replyText}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        {/* Voice controls */}
        <div className="flex flex-col items-center w-full py-2">
          {(micActive || listening) ? (
            <>
              <div className="mb-1 sm:mb-2 text-center text-slate-500 text-xs sm:text-sm font-semibold">listening…</div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-emerald-300 flex items-center justify-center mb-2 shadow-lg transition-all duration-300">
                {/* Optionally add a mic icon inside */}
              </div>
            </>
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-emerald-100 flex items-center justify-center mb-2 transition-all duration-300">
              <svg width="40" height="40" fill="none" viewBox="0 0 32 32">
                <rect x="12" y="6" width="8" height="14" rx="4" fill="#16a34a" />
                <rect x="14" y="22" width="4" height="4" rx="2" fill="#d1fae5" />
                <rect x="10" y="26" width="12" height="2" rx="1" fill="#d1fae5" />
              </svg>
            </div>
          )}
          <div className="flex justify-center gap-2 sm:gap-8 w-full mb-2">
            {/* Play/Pause/Stop for assistant reply */}
            <button
              className="rounded-full bg-emerald-100 hover:bg-emerald-200 p-2 sm:p-4 shadow transition"
              onClick={() => {
                if (isSpeaking) {
                  pauseSpeaking();
                } else if (speakingIdx !== null) {
                  resumeSpeaking();
                } else {
                  const last = msgs.findLast(m => m.role === "assistant");
                  if (last) speak(last.text, msgs.length - 1);
                }
              }}
              aria-label={isSpeaking ? "Pause" : speakingIdx !== null ? "Resume" : "Play"}
              disabled={msgs.filter(m => m.role === "assistant").length === 0}
            >
              {isSpeaking ? (
                // Pause icon
                <svg width="24" height="24" fill="none" viewBox="0 0 28 28">
                  <rect x="7" y="7" width="4" height="14" rx="2" fill="#16a34a"/>
                  <rect x="17" y="7" width="4" height="14" rx="2" fill="#16a34a"/>
                </svg>
              ) : speakingIdx !== null ? (
                // Resume icon (play)
                <svg width="24" height="24" fill="none" viewBox="0 0 28 28">
                  <circle cx="14" cy="14" r="14" fill="#d1fae5"/>
                  <path d="M10 8v12l8-6-8-6z" fill="#16a34a"/>
                </svg>
              ) : (
                // Play icon
                <svg width="24" height="24" fill="none" viewBox="0 0 28 28">
                  <circle cx="14" cy="14" r="14" fill="#d1fae5"/>
                  <path d="M10 8v12l8-6-8-6z" fill="#16a34a"/>
                </svg>
              )}
            </button>
            {/* Stop button */}
            <button
              className="rounded-full bg-slate-100 hover:bg-slate-200 p-2 sm:p-4 shadow transition"
              onClick={stopSpeaking}
              aria-label="Stop"
              disabled={speakingIdx === null && !isSpeaking}
            >
              <svg width="24" height="24" fill="none" viewBox="0 0 32 32">
                <rect x="10" y="10" width="12" height="12" rx="3" fill="#334155" />
              </svg>
            </button>
            {/* Mic/Stop */}
            <button
              onClick={handleMicToggle}
              disabled={loading || isProcessing}
              className={`rounded-full ${micActive ? "bg-emerald-400" : "bg-emerald-600 hover:bg-emerald-700"} text-white shadow w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center text-xl sm:text-2xl transition-all border-4 border-white`}
              aria-label={micActive ? "Stop Recording" : "Start Recording"}
            >
              {micActive ? (
                <svg width="28" height="28" fill="none" viewBox="0 0 32 32">
                  <rect x="10" y="10" width="12" height="12" rx="3" fill="#fff" />
                </svg>
              ) : (
                <svg width="28" height="28" fill="none" viewBox="0 0 32 32">
                  <rect x="12" y="6" width="8" height="14" rx="4" fill="white" />
                  <rect x="14" y="22" width="4" height="4" rx="2" fill="white" />
                  <rect x="10" y="26" width="12" height="2" rx="1" fill="#d1fae5" />
                </svg>
              )}
            </button>
            {/* Cancel/clear input */}
            <button
              className="rounded-full bg-slate-100 hover:bg-slate-200 p-2 sm:p-4 shadow transition"
              onClick={() => {
                setInputText("");
                setPartial("");
                setMicActive(false);
                setListening(false);
                recognitionRef.current?.stop();
              }}
              aria-label="Cancel"
            >
              <svg width="24" height="24" fill="none" viewBox="0 0 28 28">
                <circle cx="14" cy="14" r="14" fill="#f1f5f9"/>
                <path d="M9 9l10 10M19 9L9 19" stroke="#334155" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
          {/* Waveform */}
          <div className="flex justify-center mb-2 min-h-[28px]">
            {(micActive || listening || speakingIdx !== null || replyLoading) && (
              <Waveform active={micActive || listening || replyLoading || speakingIdx !== null} />
            )}
          </div>
        </div>

        {/* Input for typing */}
        <div className="w-full flex items-center gap-1 sm:gap-2 mt-2 sm:mt-4 px-2 sm:px-0">
          <input
            type="text"
            className="flex-1 text-base sm:text-lg text-slate-900 font-medium bg-slate-50 rounded-xl px-3 sm:px-4 py-2 sm:py-3 outline-none border border-emerald-100"
            placeholder={listening || micActive ? "Listening…" : "Type or use mic"}
            value={listening || micActive ? inputText + (partial ? " " + partial : "") : inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isProcessing}
          />
          <button
            onClick={handleSend}
            disabled={isProcessing || !inputText.trim()}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow px-4 sm:px-6 py-2 sm:py-3 font-semibold text-base sm:text-lg transition-all"
          >
            Send
          </button>
          <button
            type="button"
            className="rounded-xl border border-emerald-200 text-emerald-700 px-2 py-2 sm:px-3 sm:py-2 text-base bg-white/70 hover:bg-emerald-50 transition ml-1"
            onClick={() => {
              setMsgs([]);
              localStorage.removeItem("cb.voice.thread");
            }}
            title="Clear chat"
            disabled={isProcessing}
          >
            🗑
          </button>
        </div>

        {/* Error */}
        {micError && (
          <div className="w-full px-2 sm:px-4 py-2 text-base sm:text-lg text-red-500 text-center mt-2 sm:mt-4">
            {micError}
          </div>
        )}
      </div>
    </div>
  );
}

function ModeDropdown({ mode, setMode }: { mode: string; setMode: (mode: string) => void }) {
  const [open, setOpen] = useState(false);
  const currentMode = MODES.find(m => m.key === mode);
  return (
    <div className="relative">
      <button
        className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold bg-emerald-600 text-white shadow border-2 border-emerald-700 transition-colors"
        onClick={() => setOpen(o => !o)}
        type="button"
      >
        <span className="text-xs">Mode:</span>
        <span className="text-base">{currentMode?.label}</span>
        <svg width="16" height="16" fill="none" className="ml-1">
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 mt-2 w-max min-w-full bg-white border border-emerald-200 rounded-lg shadow-lg z-40">
          {MODES.map(m => (
            <button
              key={m.key}
              className="block w-full text-left px-4 py-2 text-emerald-700 hover:bg-emerald-50 font-medium"
              onClick={() => {
                setMode(m.key);
                setOpen(false);
              }}
              type="button"
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}