import type { Metadata } from "next";
import Link from "next/link";
import { Geist_Mono, Google_Sans_Flex } from "next/font/google";
import {
  ArrowLeft,
  ChartColumn,
  ClipboardPen,
  Hourglass,
  History,
  BriefcaseBusiness,
  Search,
  Settings,
  ScrollText,
  Target,
  Timer,
  Users,
  KeyRound,
  Panda,
  LogIn,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import CodeBlock from "./CodeBlock";
import ScrollProgress from "@/app/components/ScrollProgress";

const googleSans = Google_Sans_Flex({
  subsets: ["latin"],
  variable: "--font-google-sans",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "easyytodo docs: pages, features and contributing",
  description: "Every page in easyytodo, what it does, and how to set the project up locally to contribute.",
};

const REPO_URL = "https://github.com/icodevishesh/easyytodo";
const TITLE = "font-[family-name:var(--font-google-sans)] font-normal";
const CARD = "rounded-xl border-2 border-zinc-200/90 bg-[#1a1a1a] shadow-[5px_5px_0_0_#3f3f46]";

/* ─── Content ──────────────────────────────────────────────────── */

type PageDoc = { icon: LucideIcon; name: string; route: string; features: string[] };

const APP_PAGES: PageDoc[] = [
  {
    icon: ClipboardPen,
    name: "Tasks",
    route: "/",
    features: [
      "Add tasks with a description, due date and category.",
      "Link a task to a weekly goal so finishing it moves the goal forward.",
      "Drag tasks between Open and Completed, or mark them done with one click.",
      "Overdue tasks are flagged; long lists are paginated.",
    ],
  },
  {
    icon: Target,
    name: "Goals",
    route: "/goals",
    features: [
      "Plan your week with goals that have a start and end date.",
      "Progress is calculated from the tasks linked to each goal.",
      "Goals are split into In Progress and Achieved.",
    ],
  },
  {
    icon: Timer,
    name: "Pomodoro",
    route: "/pomodoro",
    features: [
      "Focus and break sessions using the durations set in Settings.",
      "Sessions are logged and feed the focus-time charts in Analytics.",
    ],
  },
  {
    icon: Hourglass,
    name: "Timer",
    route: "/timer",
    features: [
      "Stopwatch with a laps log, plus a countdown mode.",
      "Optional beep sound.",
      "Save a set of laps and resume it later from Saved sessions.",
    ],
  },
  {
    icon: History,
    name: "History",
    route: "/history",
    features: ["Browse past tasks, split into Completed and Incomplete.", "Delete old entries you no longer need."],
  },
  {
    icon: ChartColumn,
    name: "Analytics",
    route: "/analytics",
    features: [
      "Productivity tab: tasks completed, current streak, on-time rate and focus hours.",
      "Tasks-per-day chart, a consistency heatmap, focus time per day and effort by category.",
      "Job Search tab: application totals and how your search is going.",
    ],
  },
  {
    icon: BriefcaseBusiness,
    name: "Job Tracker",
    route: "/jobs",
    features: [
      "Paste a job link: the company, role and other details are filled in for you (Gemini extraction).",
      "Or add a job manually.",
      "Track each application's status: Applied, Offered, Rejected or No response.",
      "KPI cards, filters and search across company and role.",
      "A banner reminds you to follow up after 10+ days with no reply.",
      "On a phone, use Share on any job page and pick easyytodo.",
    ],
  },
  {
    icon: Search,
    name: "Job Search",
    route: "/job-search",
    features: [
      "Search for jobs with your own queries, locations, country and date range (powered by Apify).",
      "Your search preferences are saved for next time.",
      "Add any result to your Job Tracker in one click.",
    ],
  },
  {
    icon: Users,
    name: "Recruiters",
    route: "/recruiters",
    features: [
      "A shared, community-built directory of HR and company contacts.",
      "Add, edit and search contacts in a table or card view.",
    ],
  },
  {
    icon: ScrollText,
    name: "Logs",
    route: "/logs",
    features: [
      "An activity log of what happened in your account, such as job extractions.",
      "Search and refresh the log.",
    ],
  },
  {
    icon: Settings,
    name: "Settings",
    route: "/settings",
    features: [
      "Day or night theme, and the companion icon shown across your dashboard.",
      "Default Pomodoro focus, short-break and long-break durations.",
      "Automatic deletion of old tasks (runs when the dashboard loads and can't be undone).",
      "Lifetime stats, plus account and database status.",
    ],
  },
];

const PUBLIC_PAGES: PageDoc[] = [
  {
    icon: Panda,
    name: "Landing page",
    route: "/",
    features: ["What signed-out visitors see at the root URL: features, how job scraping works and how to contribute."],
  },
  {
    icon: LogIn,
    name: "Sign in & sign up",
    route: "/login · /signup",
    features: ["Create an account or sign in with email and password."],
  },
  {
    icon: KeyRound,
    name: "Password reset",
    route: "/forgot-password · /reset-password",
    features: ["Request a reset link, then choose a new password."],
  },
];

const ENV_EXAMPLE = `# MongoDB: all app data. Local by default; use your Atlas mongodb+srv:// string if you prefer
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=easytodo

# Signs login sessions; generate your own: openssl rand -base64 32
# (the placeholder is for local development only: production refuses to start with it)
JWT_SECRET=replace-with-a-long-random-secret

# Gemini: fills in job details from pasted links
API_KEY=your-gemini-api-key

# Apify: powers Job Search
APIFY_API_TOKEN=your-apify-token

# Redis: job queue and rate limiting. Local by default; for Upstash use its
# rediss://default:<token>@<your-db>.upstash.io:6379 URL
REDIS_URL=redis://127.0.0.1:6379

# Optional: "inline" (default) or "queue" (needs npm run worker)
EXTRACTION_MODE=inline`;

const TABS = [
  { id: "app", label: "Inside the app" },
  { id: "contribute", label: "Contributor guide" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const TOC: Record<TabId, { id: string; label: string }[]> = {
  app: [
    { id: "pages", label: "App pages" },
    { id: "public", label: "Public pages" },
  ],
  contribute: [
    { id: "contribute", label: "Setup steps" },
    { id: "env", label: "Full .env example" },
    { id: "pull-request", label: "Opening a pull request" },
  ],
};

/* ─── Small building blocks ────────────────────────────────────── */

const Code = CodeBlock;

function Inline({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-[#2a2a2a] px-1.5 py-0.5 font-[family-name:var(--font-geist-mono)] text-[0.85em] text-app-accent">{children}</code>;
}

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-app-accent underline underline-offset-4 hover:brightness-125">
      {children}
    </a>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="relative pl-12">
      <span className="absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-md bg-app-accent text-sm font-bold text-black shadow-[3px_3px_0_0_#4d6b10]">
        {n}
      </span>
      <h3 className={`${TITLE} pt-0.5 text-xl`}>{title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-zinc-300">{children}</div>
    </li>
  );
}

function PageCard({ page }: { page: PageDoc }) {
  const Icon = page.icon;
  return (
    <article className={`${CARD} p-5`}>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-app-accent text-black">
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <h3 className={`${TITLE} text-lg leading-tight`}>{page.name}</h3>
          <p className="truncate text-xs text-zinc-500">{page.route}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {page.features.map((f) => (
          <li key={f} className="flex gap-2 text-sm leading-relaxed text-zinc-300">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-app-accent" />
            {f}
          </li>
        ))}
      </ul>
    </article>
  );
}

/* ─── Page ─────────────────────────────────────────────────────── */

export default async function DocsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab: rawTab } = await searchParams;
  const tab: TabId = rawTab === "contribute" ? "contribute" : "app";

  return (
    <div
      className={`${googleSans.variable} ${geistMono.variable} min-h-screen bg-[#141414] text-zinc-100`}
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "22px 22px",
      }}
    >
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#141414]/85 backdrop-blur">
        <ScrollProgress />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <Panda size={28} strokeWidth={2.2} />
            <span className="font-display text-lg font-semibold tracking-[0.18em] text-app-accent">easyytodo</span>
            <span className="ml-1 rounded border border-zinc-600 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-zinc-400">
              docs
            </span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-zinc-300 hover:text-app-accent">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[200px_1fr]">
        {/* Table of contents */}
        <nav className="hidden lg:block" aria-label="On this page">
          <div className="sticky top-24">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-app-accent">On this page</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {TOC[tab].map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="text-zinc-400 transition hover:text-app-accent">
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <main className="min-w-0">
          <h1 className={`${TITLE} text-4xl sm:text-5xl`}>
            easyytodo <span className="text-app-accent">docs</span>
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-zinc-300">
            easyytodo is a free, open-source workspace for tasks, goals, focus time and your job search. This page lists
            every page in the app and what it does, and a separate contributor guide that walks you through setting the
            project up locally.
          </p>

          {/* Tabs: the URL decides which one shows, so each can be linked to. */}
          <div role="tablist" aria-label="Documentation sections" className="mt-8 flex gap-2 border-b-2 border-zinc-700">
            {TABS.map((t) => {
              const active = t.id === tab;
              return (
                <Link
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  href={t.id === "app" ? "/docs" : `/docs?tab=${t.id}`}
                  scroll={false}
                  className={`-mb-0.5 rounded-t-md border-2 border-b-0 px-5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "border-app-accent bg-app-accent text-black"
                      : "border-transparent text-zinc-300 hover:text-app-accent"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </div>

          {tab === "app" && (
            <>
          {/* Pages & features */}
          <section id="pages" className="scroll-mt-24 pt-14">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-app-accent">Pages & features</p>
            <h2 className={`${TITLE} mt-2 text-3xl`}>Inside the app</h2>
            <p className="mt-3 text-sm text-zinc-400">These pages need you to be signed in.</p>
            <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {APP_PAGES.map((p) => (
                <PageCard key={p.name} page={p} />
              ))}
            </div>

            <h2 id="public" className={`${TITLE} mt-14 scroll-mt-24 text-3xl`}>Public pages</h2>
            <p className="mt-3 text-sm text-zinc-400">Anyone can open these without an account.</p>
            <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {PUBLIC_PAGES.map((p) => (
                <PageCard key={p.name} page={p} />
              ))}
            </div>
          </section>

            </>
          )}

          {tab === "contribute" && (
            <>
          {/* Contributing */}
          <section id="contribute" className="scroll-mt-24 pt-16">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-app-accent">Contributing</p>
            <h2 className={`${TITLE} mt-2 text-3xl`}>How to contribute</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300">
              You&apos;ll need <strong className="text-zinc-100">Node.js 20.9 or newer</strong>, Git, and free accounts
              on Google AI Studio, MongoDB Atlas, Upstash and Apify. Every value you collect below goes into a{" "}
              <Inline>.env</Inline> file in the project root. Never commit that file: it holds your secrets.
            </p>

            <ol className={`${CARD} mt-8 space-y-10 p-6 sm:p-8`}>
              <Step n={1} title="Fork and clone the project">
                <p>
                  Fork <Ext href={REPO_URL}>icodevishesh/easyytodo</Ext> on GitHub, then clone your fork:
                </p>
                <Code>{`git clone https://github.com/<your-username>/easyytodo.git
cd easyytodo`}</Code>
              </Step>

              <Step n={2} title="Install dependencies">
                <Code>{`npm install`}</Code>
              </Step>

              <Step n={3} title="Create your .env file">
                <p>Copy the example file. You&apos;ll fill in each value in the steps below.</p>
                <Code>{`cp .env.example .env`}</Code>
              </Step>

              <Step n={4} title="Create a Gemini API key">
                <p>
                  Gemini reads pasted job links and fills in the company, role and other details. Create a key in{" "}
                  <Ext href="https://aistudio.google.com/apikey">Google AI Studio</Ext> and add it as:
                </p>
                <Code>{`API_KEY=your-gemini-api-key`}</Code>
              </Step>

              <Step n={5} title="Create a MongoDB database">
                <p>
                  Create a free cluster on <Ext href="https://www.mongodb.com/cloud/atlas/register">MongoDB Atlas</Ext>,
                  add a database user, and allow your IP address under Network Access. Then choose{" "}
                  <strong className="text-zinc-100">Connect → Drivers</strong> and copy the connection string.
                </p>
                <Code>{`MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/
MONGODB_DB=easytodo`}</Code>
                <p>
                  <Inline>MONGODB_DB</Inline> is optional and defaults to <Inline>easytodo</Inline>. Collections and
                  indexes are created automatically the first time the app connects.
                </p>
              </Step>

              <Step n={6} title="Create a Redis database on Upstash">
                <p>
                  Redis runs the background job queue and rate-limits job searches. Create a free database on{" "}
                  <Ext href="https://console.upstash.com/">Upstash</Ext>. On its page, find the Redis connection URL
                  that starts with <Inline>rediss://</Inline>. It already contains your database token as the
                  password, so this one value covers both the URL and the token:
                </p>
                <Code>{`REDIS_URL=rediss://default:<token>@<your-db>.upstash.io:6379`}</Code>
                <p>
                  Use the <Inline>rediss://</Inline> URL, not the <Inline>https://</Inline> REST URL. The app connects
                  over the Redis protocol, so it doesn&apos;t use the REST URL and token.
                </p>
              </Step>

              <Step n={7} title="Add your Apify API token">
                <p>
                  Apify powers the Job Search page. Sign up at <Ext href="https://console.apify.com/">Apify</Ext>, then
                  copy your token from <strong className="text-zinc-100">Settings → API &amp; Integrations</strong>.
                </p>
                <Code>{`APIFY_API_TOKEN=your-apify-token`}</Code>
              </Step>

              <Step n={8} title="Define a JWT secret">
                <p>This signs login sessions. Generate a long random string and paste it in:</p>
                <Code>{`openssl rand -base64 32`}</Code>
                <Code>{`JWT_SECRET=the-string-you-just-generated`}</Code>
              </Step>

              <Step n={9} title="Run the app">
                <Code>{`npm run dev`}</Code>
                <p>
                  Open <Inline>http://localhost:3000</Inline> and sign up for a local account. Job extraction runs
                  inside the app by default. To test the Redis-backed queue instead, set{" "}
                  <Inline>EXTRACTION_MODE=queue</Inline> and start the worker in a second terminal:
                </p>
                <Code>{`npm run worker`}</Code>
              </Step>
            </ol>
          </section>

          {/* Env example */}
          <section id="env" className="scroll-mt-24 pt-16">
            <h2 className={`${TITLE} text-3xl`}>Full .env example</h2>
            <p className="mt-3 text-sm text-zinc-400">
              The same template is in <Inline>.env.example</Inline> in the repo.
            </p>
            <Code>{ENV_EXAMPLE}</Code>
          </section>

          {/* PR */}
          <section id="pull-request" className="scroll-mt-24 pt-16">
            <h2 className={`${TITLE} text-3xl`}>Opening a pull request</h2>
            <ol className="mt-5 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-zinc-300 marker:text-app-accent">
              <li>
                Create a branch for your change: <Inline>git checkout -b fix/short-description</Inline>
              </li>
              <li>Make your change and check it in the browser.</li>
              <li>
                Run the linter and tests: <Inline>npm run lint</Inline> and <Inline>npm test</Inline>
              </li>
              <li>Commit, push the branch to your fork and open a pull request against main.</li>
              <li>Describe what you changed and why. Screenshots help for anything visual.</li>
            </ol>
            <p className="mt-6 text-sm text-zinc-400">
              Not sure where to start? Check the <Ext href={`${REPO_URL}/issues`}>open issues</Ext>, or open one to
              suggest a feature or report a bug.
            </p>
          </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
