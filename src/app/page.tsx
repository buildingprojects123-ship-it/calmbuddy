// app/(marketing)/page.tsx
// Hydration-safe, spacious landing page with Light/Dark toggle + Voice Mode.
// Uses pure-CSS waveform (no inline heights) to avoid SSR/CSR mismatches.

'use client';
import { useEffect, useRef, useState } from 'react';

export default function Page() {
  const b1 = useRef<HTMLDivElement>(null);
  const b2 = useRef<HTMLDivElement>(null);
  const b3 = useRef<HTMLDivElement>(null);

  const [dark, setDark] = useState<boolean | null>(null);
  const [mounted, setMounted] = useState(false);
  const [modesOpen, setModesOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('theme');
    setDark(saved === 'dark');
    setMounted(true);
  }, []);

  useEffect(() => {
    if (dark === null) return;
    if (dark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [dark]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (b1.current) b1.current.style.transform = `translate3d(0, ${y * 0.04}px, 0)`;
      if (b2.current) b2.current.style.transform = `translate3d(0, ${y * -0.03}px, 0)`;
      if (b3.current) b3.current.style.transform = `translate3d(0, ${y * 0.02}px, 0)`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (dark === null) {
    return <div style={{ minHeight: "100vh", background: "#e6fff2" }} />;
  }

  return (
    <main
      style={{
        background: dark
          ? undefined
          : "linear-gradient(120deg, #e6fff2 0%, #f8fafc 100%)",
        backgroundColor: dark ? undefined : "#e6fff2",
      }}
      className="relative min-h-screen overflow-hidden text-slate-900 dark:text-slate-100 selection:bg-emerald-200/60 selection:text-emerald-900 dark:bg-gradient-to-b dark:from-slate-950 dark:via-slate-900 dark:to-slate-950"
    >
      {/* Navbar - transparent */}
      <nav className="px-6 py-4 flex items-center justify-between sticky top-0 z-30 bg-transparent backdrop-blur border-b border-emerald-100 dark:border-emerald-900">
        <a href="/" className="flex items-center gap-3">
          <div className="rounded-full bg-emerald-600 text-white font-bold w-10 h-10 flex items-center justify-center text-xl shadow">CB</div>
          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tracking-tight">CalmBuddy</span>
        </a>
        <div className="flex gap-4 items-center">
          <a href="/chat" className="font-semibold hover:underline text-emerald-700 dark:text-emerald-400 px-3 py-2 rounded-xl text-base">Chat</a>
          <a href="/voice" className="font-semibold hover:underline text-emerald-700 dark:text-emerald-400 px-3 py-2 rounded-xl text-base">Voice</a>
          <a href="#features" className="hidden md:inline font-semibold hover:underline text-emerald-700 dark:text-emerald-400 px-3 py-2 rounded-xl text-base">Features</a>
          <a href="#faq" className="hidden md:inline font-semibold hover:underline text-emerald-700 dark:text-emerald-400 px-3 py-2 rounded-xl text-base">FAQ</a>
          <button
            onClick={() => setDark((d) => !d)}
            className="rounded-full bg-white/60 dark:bg-slate-900/60 border border-emerald-300 dark:border-emerald-800 px-3 py-2 shadow text-emerald-700 dark:text-emerald-200 font-semibold transition-all ml-2 text-base"
            aria-label="Toggle theme"
          >
            {dark ? "🌞" : "🌙"}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto flex flex-col md:flex-row items-center gap-8 sm:gap-12 px-3 sm:px-6 lg:px-12 py-10 sm:py-16 md:py-24">
        <div className="flex-1 flex flex-col items-start justify-center">
          <h1 className="text-4xl sm:text-6xl font-extrabold leading-tight tracking-tight text-emerald-700 dark:text-emerald-400 mb-6">
            Calm, real-time<br />support for your<br /><span className="text-emerald-600 dark:text-emerald-400">mind & mood.</span>
          </h1>
          <p className="text-lg sm:text-2xl max-w-xl mb-8 text-emerald-700 dark:text-emerald-300">
            CalmBuddy is your friendly AI companion for stress, exams, and everyday life. Speak or type. Get instant, relatable support.
          </p>
          {/* Updated buttons: smaller, always side by side */}
          <div className="flex flex-row gap-2 w-full max-w-xs">
            <a
              href="/chat"
              className="rounded-2xl bg-emerald-700 px-3 py-2 text-sm sm:text-base text-white font-semibold shadow hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-1/2 text-center transition"
            >
              Start Talking
            </a>
            <a
              href="#features"
              className="rounded-2xl border-2 border-emerald-700 px-3 py-2 text-sm sm:text-base text-emerald-700 bg-white hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-1/2 text-center font-semibold transition"
            >
              See Features
            </a>
          </div>
          <p className="mt-4 text-sm text-emerald-600 dark:text-emerald-400">
            Not medical therapy. If you feel unsafe, contact local help immediately.
          </p>
        </div>
        <div className="flex-1 flex justify-center items-center">
          <PreviewCard
            light={!dark}
            forceBg={dark ? "dark" : "light"}
            style={{
              width: "100%",
              maxWidth: "480px",
              boxShadow: "0 8px 32px 0 rgba(16,185,129,0.12)",
              borderRadius: "1.5rem",
              border: "2px solid #14b8a6",
              background: dark ? "#101826" : "#fff",
              padding: "2rem"
            }}
          />
        </div>
      </section>

      {/* Modes Section */}
      <section className="container mx-auto px-4 sm:px-10 lg:px-16 py-16 flex flex-col items-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-emerald-700 dark:text-emerald-400 mb-10 text-center">Modes</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 w-full max-w-6xl">
          <ModeCard title="Friend" desc="Chill, supportive, Gen-Z vibe with tiny action steps." light={!dark}/>
          <ModeCard title="Mom" desc="Warm, reassuring, practical routines that keep you steady." light={!dark}/>
          <ModeCard title="Therapist" desc="Calm, validating, supportive like a real therapist." light={!dark}/>
          <ModeCard title="GF/BF" desc="Caring, romantic, and affectionate support—like a loving partner." light={!dark}/>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 sm:px-10 lg:px-16 py-16 flex flex-col items-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-emerald-700 dark:text-emerald-400 mb-10 text-center">Features</h2>
        <h3 className="text-center text-2xl sm:text-4xl font-semibold tracking-tight md:text-5xl mb-6 sm:mb-10 text-emerald-700 dark:text-emerald-400">Built for comfort, privacy, and clarity</h3>
        <p className="mx-auto max-w-2xl text-center text-lg sm:text-xl text-emerald-700 dark:text-emerald-300 mb-10">
          Onboard in seconds. Switch modes anytime. Voice or text. Your data is private.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-5xl">
          <Feat title="Context Memory" desc="Remembers your story for more helpful replies." light={!dark} />
          <Feat title="Optimized Help" desc="Gives actionable plans, not just advice." light={!dark} />
          <Feat title="Voice In & Out" desc="Talk or listen, hands-free." light={!dark} />
          <Feat title="Daily Check-ins" desc="Gentle nudges to keep you on track." light={!dark} />
          <Feat title="Offline Tips" desc="Helpful exercises even without internet." light={!dark} />
          <Feat title="Safety First" desc="Your privacy and safety are always protected." light={!dark} />
        </div>
      </section>

      {/* Voice Mode Section */}
      <section
        id="voice"
        className="container mx-auto px-2 sm:px-4 py-12 sm:py-20 flex flex-col items-center"
      >
        <div className={`w-full max-w-4xl rounded-3xl border-2 border-emerald-600 shadow-2xl px-4 sm:px-12 py-10 sm:py-14 flex flex-col items-center
    ${dark ? "bg-[#101826]" : "bg-white"}`}>
          <h2 className={`text-3xl sm:text-4xl font-extrabold mb-8 w-full text-center ${dark ? "text-white" : "text-emerald-700"}`}>
            Voice Mode
          </h2>
          <div className="w-full flex flex-col items-center">
            <div className="w-full flex justify-center">
              <PreviewVoiceCard
                light={!dark}
                forceBg={dark ? "dark" : "light"}
                style={{
                  width: "100%",
                  maxWidth: "600px",
                  margin: "0 auto",
                  background: "#fff",
                  border: "none",
                  boxShadow: "0 8px 32px 0 rgba(16,185,129,0.10)",
                  padding: "2rem 1.5rem",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Why Students Like It */}
      <section className="container mx-auto px-4 sm:px-10 lg:px-16 py-16 flex flex-col items-center">
        <div className={`rounded-2xl border-2 border-emerald-600 ${dark ? "bg-[#101826]" : "bg-white"} p-10 shadow-xl w-full max-w-3xl`}>
          <h3 className="text-2xl font-bold mb-4 text-emerald-700">Why students like it</h3>
          <ul className="list-disc pl-5 font-semibold text-lg text-emerald-700 space-y-3">
            <li>Feels like talking to a friend, not a robot</li>
            <li>3-step plans that actually reduce overwhelm</li>
            <li>India-aware tone for exams, family, hostel life</li>
          </ul>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container mx-auto px-4 sm:px-10 lg:px-16 py-16 flex flex-col items-center">
        <h2 className="text-2xl font-bold text-emerald-700 mb-8">What users say</h2>
        <div className="grid gap-8 sm:grid-cols-3 w-full max-w-5xl">
          <TestimonialCard q="The ‘Mom’ mode got me through finals week." n="Aanya, 2nd year" light={!dark} />
          <TestimonialCard q="I panic less because the plan is tiny and doable." n="Rohit, JEE aspirant" light={!dark} />
          <TestimonialCard q="Voice replies feel human. I use it on bus rides." n="Meera, hostel" light={!dark} />
        </div>
      </section>

      {/* FAQs */}
      <section id="faq" className="container mx-auto px-4 sm:px-10 lg:px-16 py-16 flex flex-col items-center">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl mb-10 text-emerald-700">FAQs</h2>
        <div className="grid gap-8 md:grid-cols-2 w-full max-w-4xl">
          <FaqCard q="Is this therapy?" a="No, CalmBuddy is not a replacement for professional therapy or counseling. It is a supportive AI buddy for everyday stress and motivation." light={!dark} />
          <FaqCard q="Is my data private?" a="Yes, your conversations are private and not shared with anyone. We do not sell your data." light={!dark} />
          <FaqCard q="Does it work offline?" a="Some features like preloaded exercises work offline, but chat and voice require internet." light={!dark} />
          <FaqCard q="Can I switch modes?" a="Yes, you can switch between Friend, Mom, Therapist, and GF/BF modes anytime during your session." light={!dark} />
          <FaqCard q="Who is CalmBuddy for?" a="Anyone who wants a friendly, relatable AI to talk to—students, professionals, or anyone needing support." light={!dark} />
        </div>
      </section>

      {/* Footer */}
      <footer className={`w-full ${dark ? "bg-[#101826]" : "bg-white"} border-t border-emerald-600 py-8 mt-10 text-center text-sm text-emerald-700`}>
        Made with care by <span className="font-semibold">Manan Sangtani</span> &mdash; CalmBuddy © {new Date().getFullYear()}
      </footer>
    </main>
  );
}

// Quote card for testimonials
function TestimonialCard({ q, n, light }: { q: string; n: string; light?: boolean }) {
   return (
    <div className={`rounded-2xl border border-emerald-300 ${light ? "bg-white" : "bg-[#101826]"} p-4 shadow-md min-w-[180px] max-w-xs flex flex-col justify-between`}>
      <p className={`font-medium mb-2 text-sm sm:text-base text-emerald-600`}>“{q}”</p>
      <span className={`text-emerald-600 text-xs sm:text-sm mt-2`}>— {n}</span>
    </div>
  );
}

function FaqCard({ q, a, light }: { q: string; a: string; light?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`rounded-3xl border-2 border-emerald-600 ${light ? "bg-white" : "bg-[#101826]"} p-6 shadow-lg backdrop-blur transition-colors cursor-pointer`}
      onClick={() => setOpen((v) => !v)}
    >
      <p className={`font-semibold text-emerald-600`}>{q}</p>
      {open && (
        <p className={`mt-3 text-emerald-600`}>{a}</p>
      )}
    </div>
  );
}


function PreviewVoiceCard({
  light,
  forceBg,
  style,
}: {
  light?: boolean;
  forceBg?: "light" | "dark";
  style?: React.CSSProperties;
}) {
  const isLight = forceBg ? forceBg === "light" : light;
  return (
    <div
      className="rounded-2xl w-full"
      style={{
        ...style,
        background: "#fff", // Always white in light mode
        border: "none",
        boxShadow: isLight
          ? "0 4px 24px 0 rgba(16,185,129,0.10)"
          : "0 4px 24px 0 rgba(16,185,129,0.18)",
        padding: "1.5rem",
      }}
    >
      <div className="flex justify-between items-center mb-4">
        <span className="font-bold text-emerald-600 text-lg">
          Preview — <span className="font-semibold">Tap to speak</span>
        </span>
        <span className="text-emerald-400 text-sm font-medium">Realtime</span>
      </div>
      <div className="flex flex-col md:flex-row items-center md:items-stretch gap-4 md:gap-6">
        {/* Waveform + Text */}
        <div className="flex flex-row items-center gap-3 flex-1 min-w-0">
          <ModernWaveform />
          <p className="text-lg md:text-xl text-emerald-700 font-medium text-center md:text-left m-0 break-words">
            “Okay, tell me what’s on your mind. I’m listening.”
          </p>
        </div>
        {/* Buttons: always side by side, compact */}
        <div className="flex flex-row gap-2 w-full md:w-auto justify-center items-center mt-3 md:mt-0">
          <button className="rounded-full bg-emerald-600 text-white font-bold px-4 py-2 text-sm shadow hover:bg-emerald-700 transition min-w-[110px]">
            ● Hold to talk
          </button>
          <button className="rounded-full border-2 border-emerald-400 text-emerald-600 font-bold px-4 py-2 text-sm bg-white hover:bg-emerald-50 transition min-w-[110px]">
            Play reply
          </button>
        </div>
      </div>
    </div>
  );
}

// Modern SVG waveform, minimal and smooth
function ModernWaveform() {
  return (
    <svg width="48" height="32" viewBox="0 0 48 32" className="block" aria-hidden>
      <g>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect
            key={i}
            x={i * 6}
            y={8}
            width={4}
            height={16}
            rx={2}
            fill="#14b8a6"
            style={{
              animation: `waveBar 1.2s ${i * 0.12}s infinite cubic-bezier(.4,0,.2,1)`,
              transformOrigin: "center bottom",
            }}
          />
        ))}
      </g>
      <style>{`
        @keyframes waveBar {
          0%,100% { height: 8px; y: 16px; }
          20% { height: 24px; y: 0px; }
          40% { height: 12px; y: 12px; }
          60% { height: 20px; y: 4px; }
          80% { height: 10px; y: 14px; }
        }
      `}</style>
    </svg>
  );
}

// --- PATCH: Fix preview card backgrounds for light mode ---
function PreviewCard({ light, forceBg, compact, style }: { light?: boolean; forceBg?: "light" | "dark"; compact?: boolean; style?: React.CSSProperties }) {
  const isLight = forceBg ? forceBg === "light" : light;
  return (
    <div
      className={`relative ${compact ? "max-w-xs mx-auto" : ""} overflow-hidden`}
      style={{
        ...style,
        background: isLight
          ? "linear-gradient(120deg, #fff 0%, #e6fff2 100%)"
          : "linear-gradient(120deg, #101826 0%, #23293a 100%)",
        boxShadow: isLight
          ? "0 8px 32px 0 rgba(16,185,129,0.10)"
          : "0 8px 32px 0 rgba(16,185,129,0.18)",
        borderRadius: "1.5rem",
        border: "none",
        padding: "1.25rem"
      }}
    >
      <div className="mb-3 text-base font-bold text-emerald-600 dark:text-emerald-400">Preview</div>
      <div className="space-y-3">
        <Bubble role="user" text="Exams in 3 days. My brain is blank and I’m freaking out." light={isLight}/>
        <Bubble role="assistant" text="Totally get it — crunch time is intense. Try 60-second box breathing, then one 25-min sprint on the easiest chapter. Which chapter will you start with?" light={isLight}/>
        <div className={`rounded-xl mt-4 shadow ${isLight ? "bg-white/90" : "bg-slate-900/80"} p-4`}>
          <p className="font-bold text-emerald-600 mb-2">Quick plan</p>
          <ul className="ml-5 mt-1 list-disc space-y-1 text-emerald-700 dark:text-emerald-200 text-base">
            <li>Now: 4-4-4-4 breathing + sip water</li>
            <li>Today: 2 Pomodoros on Chapter 7</li>
            <li>This week: Sleep by 11; morning recall</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// Feature heading for mobile
function FeatureHeading({ title, light }: { title: string; light?: boolean }) {
  return (
    <div className={`rounded-2xl border-2 ${light ? "border-emerald-600 bg-white" : "border-emerald-700 bg-slate-900/80"} flex items-center justify-center p-3 h-16`}>
      <span className={`font-semibold text-sm sm:text-lg ${light ? "text-emerald-900" : "text-emerald-200"}`}>{title}</span>
    </div>
  );
}


function ModeCard({ title, desc, light }: { title: string; desc: string; light?: boolean }) {
  return (
    <div className={`rounded-3xl border-2 ${light ? "border-emerald-600 bg-white" : "border-emerald-700 bg-slate-900/80"} p-6 shadow-lg backdrop-blur`}>
      <div className={`mb-1 text-sm font-semibold ${light ? "text-emerald-700" : "text-emerald-300"}`}>{title} mode</div>
      <p className={`leading-relaxed ${light ? "text-emerald-800" : "text-emerald-200"}`}>{desc}</p>
    </div>
  );
}

function Feat({ title, desc, light }: { title: string; desc: string; light?: boolean }) {
  return (
    <div className={`rounded-3xl border-2 ${light ? "border-emerald-600 bg-white" : "border-emerald-700 bg-slate-900/80"} p-6 shadow-lg backdrop-blur`}>
      <h3 className={`text-lg font-semibold ${light ? "text-emerald-900" : "text-emerald-200"}`}>{title}</h3>
      <p className={`mt-2 leading-relaxed ${light ? "text-emerald-800" : "text-emerald-800"}`}>{desc}</p>
    </div>
  );
}

function Bubble({ role, text, light }: { role: 'user'|'assistant'; text: string; light?: boolean }) {
  const isUser = role === 'user';
  return (
    <div
      className={`max-w-full break-words rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm ${
        isUser
          ? light
            ? 'ml-auto bg-emerald-100 text-emerald-900'
            : 'ml-auto bg-emerald-900/40 text-emerald-100'
          : light
            ? 'bg-white text-emerald-900 border border-emerald-100'
            : 'bg-slate-800 text-emerald-100 border border-emerald-700'
      }`}
    >
      {text}
    </div>
  );
}

// Why students like it card
function WhyStudentsCard({ light }: { light?: boolean }) {
  return (
    <div className={`rounded-2xl border ${light ? "border-emerald-300 bg-white" : "border-emerald-700 bg-slate-900/80"} p-3 sm:p-6 shadow-md`}>
      <h3 className={`text-base sm:text-xl font-bold mb-1 sm:mb-2 ${light ? "text-emerald-700" : "text-emerald-400"}`}>Why students like it</h3>
      <ul className={`list-disc pl-5 font-semibold text-xs sm:text-base ${light ? "text-emerald-800" : "text-emerald-400"}`}>
        <li>Feels like talking to a friend, not a robot</li>
        <li>3-step plans that actually reduce overwhelm</li>
        <li>India-aware tone for exams, family, hostel life</li>
      </ul>
    </div>
  );
}



