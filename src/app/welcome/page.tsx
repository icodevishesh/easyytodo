import type { Metadata } from "next";
import Link from "next/link";
import { Geist_Mono, Google_Sans_Flex } from "next/font/google";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChartColumn,
  ChartNoAxesColumn,
  Check,
  ClipboardPen,
  Code,
  GitFork,
  GitPullRequest,
  GraduationCap,
  Hourglass,
  Mail,
  Menu,
  Panda,
  Rocket,
  ScrollText,
  Search,
  SquareCheckBig,
  Target,
  Timer,
  Users,
  SquareArrowRightEnter,
  Play,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import RevealOnScroll from "./RevealOnScroll";
import ScrollProgress from "@/app/components/ScrollProgress";
import ScrapePipeline from "./ScrapePipeline";
import ConsistencyHeatmap from "./ConsistencyHeatmap";

// Titles use Google Sans Flex.
const googleSans = Google_Sans_Flex({
  subsets: ["latin"],
  variable: "--font-google-sans",
  display: "swap",
  // next/font has no metrics for Google Sans Flex, so it can't build an adjusted
  // fallback (and warns about it). Skip that and use a plain system fallback instead.
  adjustFontFallback: false,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

// Body text uses Geist Mono for a retro, terminal / pixel feel.
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "easyytodo: productivity & career workspace",
  description:
    "Manage your tasks, goals, focus time and job search, all in one place. Free, open source and community driven.",
};

const REPO_URL = "https://github.com/icodevishesh/easyytodo";
const AUTHOR_URL = "https://github.com/icodevishesh";

const NAV = [
  { label: "Home", href: "#top" },
  // { label: "Features", href: "#features" },
  // { label: "Use Cases", href: "#use-cases" },
  // { label: "Roadmap", href: "#roadmap" },
  { label: "Contribute", href: "#contribute" },
  { label: "Docs", href: "/docs" },
];

const FEATURES: { icon: LucideIcon; title: string; body: string; highlight?: boolean }[] = [
  {
    icon: SquareCheckBig,
    title: "Task Management",
    body: "Organize daily tasks, set priorities and stay on top of your work.",
  },
  {
    icon: Target,
    title: "Goals & Progress",
    body: "Set short and long term goals and track your consistency.",
  },
  {
    icon: Timer,
    title: "Focus & Pomodoro",
    body: "Stay focused with timed sessions and build a productive routine.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Smart Job Tracking",
    body: "Save job links, autofill the details, track applications and get reminders to follow up.",
    highlight: true,
  },
];

const MORE: { icon: LucideIcon; title: string; soon?: boolean; body: string }[] = [
  {
    icon: Search,
    title: "Job Discovery",
    body: "Find relevant job opportunities based on your preferences.",
  },
  {
    icon: Users,
    title: "HR & Company Directory",
    body: "A shared database of HR and company contacts, built by the community.",
  },
  {
    icon: Mail,
    title: "Cold Emailing",
    soon: true,
    body: "Generate personalized emails with ready templates.",
  },
  {
    icon: ChartColumn,
    title: "Analytics & Insights",
    body: "Track your productivity and job search progress with meaningful data.",
  },
];

const USE_CASES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: GraduationCap,
    title: "Students",
    body: "Plan study sessions, track Pomodoros and keep exam prep consistent.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Job seekers",
    body: "Log every application, see who hasn't replied and follow up on time.",
  },
  {
    icon: Rocket,
    title: "Builders",
    body: "Break side projects into tasks and goals, then measure real progress.",
  },
];

const ROADMAP: { status: "Shipped" | "Building" | "Planned"; items: string[] }[] = [
  { status: "Shipped", items: ["Tasks & categories", "Goals", "Pomodoro & study timer", "Job tracker", "Analytics"] },
  { status: "Building", items: ["Job discovery", "Recruiter directory", "Activity logs"] },
  { status: "Planned", items: ["Cold emailing templates", "Email reminders to follow up", "Mobile share target"] },
];

// Bar heights for the hero chart mockup (mirrors the real "Tasks completed per day" chart).
const BARS = [0, 0, 0, 100, 0, 0, 100, 40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 0];

// Stagger helper for [data-reveal] load-in animations (see RevealOnScroll + globals.css).
const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

const PIXEL = "border-2 border-zinc-200/90 shadow-[5px_5px_0_0_#3f3f46]";
const PIXEL_ACCENT = "border-2 border-app-accent shadow-[5px_5px_0_0_var(--app-accent)]";

export default function LandingPage() {
  return (
    <div
      id="top"
      className={`${googleSans.variable} ${geistMono.variable} ${geistMono.className} relative min-h-screen overflow-x-clip bg-[#141414] text-zinc-100`}
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "22px 22px",
      }}
    >
      <Header />

      <main className="mx-auto max-w-7xl px-5 sm:px-8">
        <Hero />
        <Features />
        <HowItWorks />
        <MoreThanTodo />
        <UseCases />
        <Consistency />
        <Roadmap />
        <Contribute />
      </main>

      <Footer />

      <RevealOnScroll />
      {/* Without JS, show everything instead of leaving it hidden. */}
      <noscript>
        <style>{`[data-reveal]{opacity:1!important;transform:none!important}[data-reveal="rise"]>*{transform:none!important}`}</style>
      </noscript>
    </div>
  );
}

/* ─── Header ─────────────────────────────────────────────────── */

function Header() {
  return (
    <header data-reveal="down" className="sticky top-0 z-30 border-b border-white/5 bg-[#141414]/85 backdrop-blur">
      <ScrollProgress />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="#top" className="flex items-center gap-2">
          <Panda className="text-zinc-100" size={30} strokeWidth={2.2} />
          <span className="font-display text-lg font-semibold tracking-[0.18em] text-app-accent">
            easyytodo
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item, i) => (
            <a
              key={item.label}
              href={item.href}
              className={
                i === 0
                  ? "rounded-md bg-app-accent px-4 py-2 text-sm font-semibold text-black shadow-[3px_3px_0_0_#4d6b10]"
                  : "rounded-md px-4 py-2 text-sm font-medium text-zinc-200 transition hover:text-app-accent"
              }
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden rounded-md border-2 border-zinc-200/90 px-5 py-2 text-sm font-semibold transition hover:border-app-accent hover:text-app-accent sm:inline-flex"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="rounded-md bg-app-accent px-5 py-2.5 text-sm font-semibold text-black shadow-[4px_4px_0_0_#4d6b10] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_0_#4d6b10]"
          >
            Get Started
          </Link>

          {/* Mobile menu (no JS needed) */}
          <details className="relative lg:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md border-2 border-zinc-200/90 [&::-webkit-details-marker]:hidden">
              <Menu size={18} />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute right-0 mt-2 w-48 rounded-lg border-2 border-zinc-200/90 bg-[#1c1c1c] p-2 shadow-[5px_5px_0_0_#3f3f46]">
              {NAV.map((item) => (
                <a key={item.label} href={item.href} className="block rounded px-3 py-2 text-sm hover:bg-white/5 hover:text-app-accent">
                  {item.label}
                </a>
              ))}
              <Link href="/login" className="block rounded px-3 py-2 text-sm hover:bg-white/5 hover:text-app-accent sm:hidden">
                Sign In
              </Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

/* ─── Hero ───────────────────────────────────────────────────── */

function Hero() {
  return (
    // min-h fills the first screen below the sticky navbar (about 72px), so the next section only appears on scroll
    <section className="grid min-h-[calc(100svh-72px)] items-center gap-14 py-12 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <span data-reveal style={delay(0)} className="inline-flex items-center gap-2 rounded-md border-2 border-app-accent px-3 py-1.5 text-xs font-medium text-zinc-200">
          <Code size={15} className="text-app-accent" />
          Open Source &amp; Community Driven
        </span>

        <h1 data-reveal style={delay(100)} className="mt-7 font-[family-name:var(--font-google-sans)] text-4xl font-normal  leading-[1.1] tracking-tight sm:text-5xl xl:text-[3.5rem]">
          Your Productivity &amp; Career Management{" "}
          <span className="text-app-accent">Workspace</span>
        </h1>

        <p data-reveal style={delay(200)} className="mt-6 max-w-lg text-base leading-relaxed text-zinc-300 sm:text-md">
          Manage your tasks, goals, focus time and job search, all in one place. Stay productive,
          consistent and ready for your next role.
        </p>

        <div data-reveal style={delay(300)} className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-md bg-app-accent px-7 py-3.5 font-semibold text-black shadow-[5px_5px_0_0_#4d6b10] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_#4d6b10]"
          >
            Get Started Free <ArrowRight size={18} />
          </Link>
          <a
            href="#features"
            className="inline-flex items-center rounded-md border-2 border-zinc-200/90 px-7 py-3 font-semibold shadow-[5px_5px_0_0_#3f3f46] transition hover:border-app-accent hover:text-app-accent"
          >
            View Features
          </a>
        </div>

        <ul data-reveal style={delay(400)} className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-zinc-300">
          {["Free to use", "Open source", "Community driven"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <Check size={16} className="text-app-accent" strokeWidth={3} />
              {t}
            </li>
          ))}
        </ul>
      </div>

      <HeroMockup />
    </section>
  );
}

function WindowBar({ title }: { title?: string }) {
  return (
    <div className="flex items-center justify-between bg-app-accent px-3 py-1.5 text-black">
      <span className="text-sm font-semibold">{title}</span>
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-3.5 w-3.5 rounded-[3px] border-2 border-black" />
        ))}
      </span>
    </div>
  );
}

function HeroMockup() {
  const tiles = [
    { label: "Tasks", value: "7", color: "text-app-accent" },
    { label: "Streak", value: "1d", color: "text-orange-400" },
    { label: "On-time", value: "14%", color: "text-red-400" },
    { label: "Focus", value: "0h", color: "text-sky-400" },
  ];
  const sideIcons = [ClipboardPen, Target, Timer, ChartNoAxesColumn, BriefcaseBusiness, Search];
  const apps = ["AI47Labs", "Madavium", "Dira Technology"];

  return (
    <div className="relative mx-auto w-full max-w-2xl" aria-hidden="true">
      {/* Sparkle accent */}
      <div className="absolute -left-6 -top-6 hidden rotate-[-20deg] gap-1.5 sm:flex">
        <span className="h-4 w-1 rounded bg-app-accent" />
        <span className="mt-2 h-4 w-1 rotate-45 rounded bg-app-accent" />
      </div>

      {/* Applications window (behind) */}
      <div data-reveal="right" style={delay(550)} className={`absolute -right-2 top-12 hidden w-[44%] overflow-hidden rounded-lg bg-[#1a1a1a] md:block ${PIXEL_ACCENT}`}>
        <WindowBar />
        <div className="p-4">
          <p className="mb-3 font-[family-name:var(--font-google-sans)] text-sm font-semibold">Your applications</p>
          <div className="space-y-2">
            {apps.map((name) => (
              <div key={name} className="flex items-center justify-between rounded-md border border-zinc-700 bg-[#222] px-3 py-2">
                <span className="flex items-center gap-2 text-xs font-medium">
                  <BriefcaseBusiness size={13} /> {name}
                </span>
                <span className="rounded-full border border-sky-400 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                  Applied
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dashboard window (front) */}
      <div data-reveal="zoom" style={delay(250)} className={`relative z-10 overflow-hidden rounded-lg bg-[#1a1a1a] md:w-[78%] ${PIXEL}`}>
        <div className="flex">
          <div className="flex flex-col items-center gap-3 border-r border-zinc-700 px-2.5 py-3">
            <Panda size={18} />
            {sideIcons.map((Icon, i) => (
              <span
                key={i}
                className={`flex h-7 w-7 items-center justify-center rounded ${i === 3 ? "bg-app-accent text-black" : "text-zinc-300"}`}
              >
                <Icon size={15} />
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <WindowBar title="easyytodo" />
            <div className="p-4">
              <p className="font-[family-name:var(--font-google-sans)] text-base font-semibold">Performance Dashboard</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {tiles.map((t) => (
                  <div key={t.label} className="rounded-md border border-zinc-600 bg-[#222] px-2 py-2">
                    <p className="text-[10px] text-zinc-400">{t.label}</p>
                    <p className={`text-lg font-semibold ${t.color}`}>{t.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-md border border-zinc-600 bg-[#222] p-3">
                <p className="text-[11px] font-semibold">Tasks completed per day</p>
                <div data-reveal="rise" className="mt-2 flex h-20 items-end gap-[3px]">
                  {BARS.map((h, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-t-[1px] bg-app-accent"
                      style={{ height: h ? `${h}%` : "2px", ...delay(700 + i * 25) }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Features ───────────────────────────────────────────────── */

function Features() {
  return (
    <section id="features" className="scroll-mt-24 py-16">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, body, highlight }, i) => (
          <article
            key={title}
            data-reveal
            style={delay(i * 100)}
            className={`rounded-xl bg-[#1a1a1a] p-6 transition hover:-translate-y-1 ${highlight ? PIXEL_ACCENT : PIXEL}`}
          >
            <div className="flex items-center gap-3">
              <Icon size={28} className="shrink-0 text-app-accent" strokeWidth={2.2} />
              <h3 className="font-[family-name:var(--font-google-sans)] text-lg font-semibold">{title}</h3>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ─── How job scraping works (Apify → Redis → Gemini) ──────────── */

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 py-14">
      <SectionHeading eyebrow="How it Works" title="How easyytodo finds and fills in jobs" />
      <div data-reveal style={delay(100)}>
        <ScrapePipeline />
      </div>
    </section>
  );
}

/* ─── More than a TODO app ───────────────────────────────────── */

function MoreThanTodo() {
  return (
    <section className="grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.25fr]">
      <div className="flex flex-col items-start gap-8 sm:flex-row sm:items-center">
        {/* Laptop illustration */}
        <div data-reveal="zoom" className="relative shrink-0" aria-hidden="true">
          <div className="absolute -right-3 -top-5 flex gap-1.5">
            <span className="h-3 w-1 -rotate-12 rounded bg-app-accent" />
            <span className="-mt-1 h-3 w-1 rounded bg-app-accent" />
            <span className="h-3 w-1 rotate-12 rounded bg-app-accent" />
          </div>
          <div className="flex h-24 w-32 items-center justify-center rounded-md border-2 border-zinc-200/90 bg-[#1a1a1a] p-2">
            <div className="flex h-full w-full items-center justify-center rounded-sm border border-zinc-600">
              <Panda size={34} />
            </div>
          </div>
          <div className="-mx-4 h-4 rounded-b-md border-2 border-zinc-200/90 bg-app-accent shadow-[4px_4px_0_0_#4d6b10]" />
        </div>

        <h2 data-reveal="left" style={delay(150)} className="font-[family-name:var(--font-google-sans)] text-3xl font-normal leading-tight sm:text-4xl">
          More than a TODO app.{" "}
          <span className="block text-app-accent">A complete productivity and career workspace.</span>
        </h2>
      </div>

      <div data-reveal="right" style={delay(100)} className={`grid overflow-hidden rounded-xl bg-[#1a1a1a] sm:grid-cols-2 ${PIXEL}`}>
        {MORE.map(({ icon: Icon, title, soon, body }, i) => (
          <div
            key={title}
            data-reveal
            style={delay(250 + i * 100)}
            className={`flex gap-4 border-dashed border-zinc-500 p-6 ${i < 3 ? "border-b" : ""} ${i === 2 ? "sm:border-b-0" : ""} ${i % 2 === 0 ? "sm:border-r" : ""}`}
          >
            <Icon size={30} className="shrink-0 text-app-accent" strokeWidth={2.2} />
            <div>
              <h3 className="font-[family-name:var(--font-google-sans)] text-base font-semibold">
                {title}
                {soon && <span className="ml-1.5 text-xs font-normal text-zinc-400">(Coming Soon)</span>}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Consistency heatmap ──────────────────────────────────────── */

function Consistency() {
  return (
    <section id="consistency" className="scroll-mt-24 py-14">
      <SectionHeading eyebrow="Consistency" title="Start tracking your consistency with a heatmap" />
      <div data-reveal style={delay(100)}>
        <ConsistencyHeatmap />
      </div>
    </section>
  );
}

/* ─── Use cases ──────────────────────────────────────────────── */

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div data-reveal className="mb-8">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-app-accent">{eyebrow}</p>
      <h2 className="mt-2 font-[family-name:var(--font-google-sans)] text-3xl font-normal sm:text-4xl">{title}</h2>
    </div>
  );
}

function UseCases() {
  return (
    <section id="use-cases" className="scroll-mt-24 py-16">
      <SectionHeading eyebrow="Use cases" title="Built for people with a lot going on" />
      <div className="grid gap-6 md:grid-cols-3">
        {USE_CASES.map(({ icon: Icon, title, body }, i) => (
          <article key={title} data-reveal style={delay(100 + i * 120)} className={`rounded-xl bg-[#1a1a1a] p-6 ${PIXEL}`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-app-accent text-black">
              <Icon size={22} />
            </span>
            <h3 className="mt-4 font-[family-name:var(--font-google-sans)] text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ─── Roadmap ────────────────────────────────────────────────── */

function Roadmap() {
  const badge = {
    Shipped: "bg-app-accent text-black",
    Building: "border border-amber-400 text-amber-300",
    Planned: "border border-zinc-500 text-zinc-300",
  } as const;
  const icon = { Shipped: Check, Building: Hourglass, Planned: ScrollText } as const;

  return (
    <section id="roadmap" className="scroll-mt-24 py-16">
      <SectionHeading eyebrow="Roadmap" title="Where easyytodo is headed" />
      <div className="grid gap-6 md:grid-cols-3">
        {ROADMAP.map(({ status, items }, i) => {
          const Icon = icon[status];
          return (
            <div key={status} data-reveal style={delay(100 + i * 120)} className={`rounded-xl bg-[#1a1a1a] p-6 ${status === "Shipped" ? PIXEL_ACCENT : PIXEL}`}>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badge[status]}`}>{status}</span>
              <ul className="mt-5 space-y-3">
                {items.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-zinc-200">
                    <Icon size={15} className="shrink-0 text-app-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ─── Contribute ─────────────────────────────────────────────── */

function Contribute() {
  return (
    <section id="contribute" className="scroll-mt-24 py-16">
      <div data-reveal="zoom" className={`flex flex-col items-start justify-between gap-8 rounded-xl bg-[#1a1a1a] p-8 md:flex-row md:items-center md:p-10 ${PIXEL_ACCENT}`}>
        <div className="max-w-xl">
          <h2 className="font-[family-name:var(--font-google-sans)] text-3xl font-normal">
            Help build <span className="text-app-accent">easyytodo</span>
          </h2>
          <p className="mt-3 leading-relaxed text-zinc-300">
            easyytodo is free and open source. Report a bug, suggest a feature, add a company to the directory or
            open a pull request. Every contribution counts.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md bg-app-accent px-6 py-3 font-semibold text-black shadow-[5px_5px_0_0_#4d6b10] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_#4d6b10]"
          >
            <GitFork size={18} /> View on GitHub
          </a>
          <a
            href={`${REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md border-2 border-zinc-200/90 px-6 py-3 font-semibold shadow-[5px_5px_0_0_#3f3f46] transition hover:border-app-accent hover:text-app-accent"
          >
            <GitPullRequest size={18} /> Open an issue
          </a>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ─────────────────────────────────────────────────── */

function Footer() {
  // Stepped "pixel hill" along the bottom edge, as in the design.
  const steps = [10, 18, 26, 34, 40, 34, 26, 18, 12, 8, 12, 20, 30, 38, 30, 22, 14, 10, 16, 26, 36, 44, 36, 26, 16];
  return (
    <footer className="relative mt-10">
      <div data-reveal className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 pb-16 text-sm text-zinc-400 sm:flex-row sm:px-8">
        <div className="flex flex-col items-center gap-1.5 sm:items-start">
          <span className="flex items-center gap-2">
            <Panda size={18} className="text-app-accent" /> easyytodo · free &amp; open source
          </span>
          <span>
            Developed by{" "}
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-app-accent underline-offset-4 hover:underline"
            >
              @icodevishesh
            </a>
          </span>
        </div>
        <div className="flex gap-6">
          <span className="flex gap-2 item-center justify-center hover:text-app-accent">
            <SquareArrowRightEnter className="w-4 h-4"/>
             <Link href="/login" className="hover:text-app-accent">Sign In</Link>
          </span>

          <span className="flex gap-2 item-center justify-center hover:text-app-accent">
            <Play className="w-4 h-4"/>
            <Link href="/signup" className="hover:text-app-accent">Get Started</Link>
          </span>

          <span className="flex gap-2 item-center justify-center hover:text-app-accent">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-github" viewBox="0 0 16 16">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/>
            </svg>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-app-accent">GitHub</a>
          </span>
        </div>
      </div>
      <div data-reveal="rise" className="flex h-11 items-end" aria-hidden="true">
        {steps.map((h, i) => (
          <span key={i} className="flex-1 bg-app-accent/80" style={{ height: `${h}px`, opacity: 0.35 + h / 80, ...delay(i * 30) }} />
        ))}
      </div>
    </footer>
  );
}
