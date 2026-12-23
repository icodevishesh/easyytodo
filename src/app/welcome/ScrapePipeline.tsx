"use client";

import { useEffect, useState } from "react";
import { Database, FileCode2, Panda, Pause, Play, Search, Sparkles } from "lucide-react";
import AgentRelay, { type RelayAgent } from "@/app/components/AgentRelay";

type Step = RelayAgent & {
  step: number;
  title: string;
  points: string[];
  code: string;
};

// The job-scraping procedure, in order. Kept in sync with docs/EXTRACTION_PIPELINE.md.
const STEPS: Step[] = [
  {
    id: "apify",
    name: "Apify",
    task: "1 · Discover",
    color: "#feaf7e",
    // icon: <Search size={20} strokeWidth={2.4} />,
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="2em" viewBox="0 0 256 256">
    <path d="M0 0h256v256H0z" fill="none" />
    <path fill="#246dff" d="M146.81 0h105.31A3.88 3.88 0 0 1 256 3.879V164.82c0 3.855-5.014 5.35-7.124 2.124L143.564 6.003C141.876 3.423 143.727 0 146.81 0" />
    <path fill="#20a34e" d="M109.19 0H3.88A3.88 3.88 0 0 0 0 3.879V164.82c0 3.855 5.014 5.35 7.124 2.124L112.436 6.003C114.124 3.423 112.273 0 109.19 0" />
    <path fill="#f86606" d="M126.196 128.855L6.562 249.39c-2.43 2.446-.696 6.61 2.753 6.61h237.469c3.434 0 5.174-4.134 2.773-6.59L131.722 128.876a3.88 3.88 0 0 0-5.526-.02" />
  </svg>,
    step: 1,
    title: "Search job boards with Apify",
    points: [
      "You choose search queries, locations, country and how recent postings should be.",
      "easyytodo runs Apify's Google Jobs actor with those preferences and reads back its results dataset.",
      "Each result is cleaned into title, company, location, salary and an apply link you can save in one click.",
    ],
    code: "src/app/api/jobs/scrape/route.ts",
  },
  {
    id: "redis",
    name: "Redis",
    task: "2 · Queue",
    color: "#ff5a4e",
    // icon: <Database size={20} strokeWidth={2.4} />,
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="2em" viewBox="0 0 128 128">
	<path d="M0 0h128v128H0z" fill="none" />
	<path fill="#a41e11" d="M121.8 93.1c-6.7 3.5-41.4 17.7-48.8 21.6s-11.5 3.8-17.3 1S13 98.1 6.3 94.9c-3.3-1.6-5-2.9-5-4.2V78s48-10.5 55.8-13.2c7.8-2.8 10.4-2.9 17-.5s46.1 9.5 52.6 11.9v12.5c0 1.3-1.5 2.7-4.9 4.4" />
	<path fill="#d82c20" d="M121.8 80.5C115.1 84 80.4 98.2 73 102.1s-11.5 3.8-17.3 1S13 85.4 6.3 82.2C-.3 79-.5 76.8 6 74.3c6.5-2.6 43.2-17 51-19.7c7.8-2.8 10.4-2.9 17-.5s41.1 16.1 47.6 18.5c6.7 2.4 6.9 4.4.2 7.9" />
	<path fill="#a41e11" d="M121.8 72.5C115.1 76 80.4 90.2 73 94.1c-7.4 3.8-11.5 3.8-17.3 1S13 77.4 6.3 74.2c-3.3-1.6-5-2.9-5-4.2V57.3s48-10.5 55.8-13.2c7.8-2.8 10.4-2.9 17-.5s46.1 9.5 52.6 11.9V68c0 1.3-1.5 2.7-4.9 4.5" />
	<path fill="#d82c20" d="M121.8 59.8c-6.7 3.5-41.4 17.7-48.8 21.6c-7.4 3.8-11.5 3.8-17.3 1S13 64.7 6.3 61.5s-6.8-5.4-.3-7.9c6.5-2.6 43.2-17 51-19.7c7.8-2.8 10.4-2.9 17-.5s41.1 16.1 47.6 18.5c6.7 2.4 6.9 4.4.2 7.9" />
	<path fill="#a41e11" d="M121.8 51c-6.7 3.5-41.4 17.7-48.8 21.6c-7.4 3.8-11.5 3.8-17.3 1C49.9 70.9 13 56 6.3 52.8c-3.3-1.6-5.1-2.9-5.1-4.2V35.9s48-10.5 55.8-13.2c7.8-2.8 10.4-2.9 17-.5s46.1 9.5 52.6 11.9v12.5c.1 1.3-1.4 2.6-4.8 4.4" />
	<path fill="#d82c20" d="M121.8 38.3C115.1 41.8 80.4 56 73 59.9c-7.4 3.8-11.5 3.8-17.3 1S13 43.3 6.3 40.1s-6.8-5.4-.3-7.9c6.5-2.6 43.2-17 51-19.7c7.8-2.8 10.4-2.9 17-.5s41.1 16.1 47.6 18.5c6.7 2.4 6.9 4.4.2 7.8" />
	<path fill="#fff" d="m80.4 26.1l-10.8 1.2l-2.5 5.8l-3.9-6.5l-12.5-1.1l9.3-3.4l-2.8-5.2l8.8 3.4l8.2-2.7L72 23zM66.5 54.5l-20.3-8.4l29.1-4.4z" />
	<ellipse cx="38.4" cy="35.4" fill="#fff" rx="15.5" ry="6" />
	<path fill="#7a0c00" d="m93.3 27.7l17.2 6.8l-17.2 6.8z" />
	<path fill="#ad2115" d="m74.3 35.3l19-7.6v13.6l-1.9.8z" />
</svg>,
    step: 2,
    title: "Queue the work in Redis",
    points: [
      "Saving a job link creates the row instantly, marked \u201cReading job details\u2026\u201d.",
      "The extraction job goes onto a BullMQ queue backed by Redis and a background worker picks it up. On serverless hosts it runs inline instead.",
      "Redis also rate-limits scraping to 20 Apify runs per user per hour, since each run costs money.",
    ],
    code: "src/lib/queue/",
  },
  {
    id: "gemini",
    name: "Gemini",
    task: "3 · Extract",
    color: "#8dd7fc",
    // icon: <Sparkles size={20} strokeWidth={2.4} />,
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="2em" viewBox="0 0 128 128">
	<path d="M0 0h128v128H0z" fill="none" />
	<defs>
		<path id="SVGLwxKdd0s" fill="#00b95c" d="M20.184 82.608c10.753-.525 18.918-12.244 18.237-26.174c-.68-13.93-9.95-24.797-20.703-24.271S-1.2 44.407-.519 58.337s9.95 24.797 20.703 24.271" />
		<path id="SVGT9BAbb4m" fill="#000" d="M32.447 0c.68 0 1.273.465 1.439 1.125a39 39 0 0 0 1.999 5.905q3.23 7.5 8.854 13.125q5.626 5.626 13.125 8.855a39 39 0 0 0 5.906 1.999c.66.166 1.124.758 1.124 1.438s-.464 1.273-1.125 1.439a39 39 0 0 0-5.905 1.999q-7.5 3.23-13.125 8.854q-5.625 5.626-8.854 13.125a39 39 0 0 0-2 5.906a1.485 1.485 0 0 1-1.438 1.124c-.68 0-1.272-.464-1.438-1.125a39 39 0 0 0-2-5.905q-3.227-7.5-8.854-13.125q-5.625-5.625-13.125-8.854a39 39 0 0 0-5.905-2A1.485 1.485 0 0 1 0 32.448c0-.68.465-1.272 1.125-1.438a39 39 0 0 0 5.905-2q7.5-3.228 13.125-8.854q5.626-5.624 8.855-13.125a39 39 0 0 0 1.999-5.905A1.485 1.485 0 0 1 32.447 0" />
	</defs>
	<g fill="none">
		<path fill="#ffe432" d="M-5.859 50.734c7.498 2.663 16.116-2.33 19.249-11.152s-.406-18.131-7.904-20.794s-16.116 2.33-19.25 11.151c-3.132 8.822.407 18.132 7.905 20.795" filter="url(#SVGvfO3YbvO)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#fc413d" d="M27.433 21.649c10.3 0 18.651-8.535 18.651-19.062s-8.35-19.062-18.651-19.062S8.78-7.94 8.78 2.587s8.35 19.062 18.652 19.062z" filter="url(#SVGSTpOYd3b)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<use href="#SVGLwxKdd0s" filter="url(#SVGmOLV3bhh)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<use href="#SVGLwxKdd0s" filter="url(#SVGmOLV3bhh)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#00b95c" d="M30.954 74.181c9.014-5.485 11.427-17.976 5.389-27.9c-6.038-9.925-18.241-13.524-27.256-8.04c-9.015 5.486-11.428 17.977-5.39 27.902c6.04 9.924 18.242 13.523 27.257 8.038" filter="url(#SVGVWaCgauB)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#3186ff" d="M67.391 42.993c10.132 0 18.346-7.91 18.346-17.666S77.523 7.66 67.391 7.66s-18.346 7.91-18.346 17.667s8.214 17.666 18.346 17.666" filter="url(#SVGPdjLxeeN)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#fbbc04" d="M-13.065 40.944c9.33 7.094 22.959 4.869 30.442-4.972c7.483-9.84 5.987-23.569-3.343-30.663S-8.924.439-16.408 10.28c-7.483 9.84-5.986 23.57 3.343 30.664" filter="url(#SVGSbWx5bQW)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#3186ff" d="M34.74 51.43c11.135 7.656 25.896 5.524 32.968-4.764s3.779-24.832-7.357-32.488C49.215 6.52 34.455 8.654 27.382 18.94c-7.072 10.288-3.779 24.833 7.357 32.49Z" filter="url(#SVGLIlv0dhR)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#749bff" d="M54.984-2.336c2.833 3.852-.808 11.34-8.131 16.727s-15.557 6.631-18.39 2.78c-2.833-3.853.807-11.342 8.13-16.728s15.558-6.631 18.39-2.78z" filter="url(#SVGEmd5stao)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#fc413d" d="M31.727 16.104C43.053 5.598 46.94-8.626 40.41-15.666S19.404-19.898 8.078-9.392s-15.214 24.73-8.683 31.77c6.53 7.04 21.006 4.232 32.332-6.274" filter="url(#SVGCvRGidom)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<path fill="#ffee48" d="M8.51 53.838c6.732 4.818 14.46 5.55 17.262 1.636c2.802-3.915-.384-10.994-7.116-15.812s-14.46-5.55-17.261-1.636c-2.802 3.915.383 10.994 7.115 15.812" filter="url(#SVGOR8Eqcgw)" mask="url(#SVGY0PXekXx)" transform="scale(1.97245)" />
		<defs>
			<linearGradient id="SVG1oAMmOOu" x1="18.447" x2="52.153" y1="43.42" y2="15.004" gradientUnits="userSpaceOnUse">
				<stop stopColor="#4893fc" />
				<stop offset=".27" stopColor="#4893fc" />
				<stop offset=".777" stopColor="#969dff" />
				<stop offset="1" stopColor="#bd99fe" />
			</linearGradient>
			<linearGradient id="SVGOnedZoDA" x1="18.447" x2="52.153" y1="43.42" y2="15.004" gradientUnits="userSpaceOnUse" href="#SVG1oAMmOOu" />
			<filter id="SVGvfO3YbvO" width="39.274" height="43.217" x="-19.824" y="13.152" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="2.46" />
			</filter>
			<filter id="SVGSTpOYd3b" width="84.868" height="85.688" x="-15.001" y="-40.257" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="11.891" />
			</filter>
			<filter id="SVGmOLV3bhh" width="79.454" height="90.916" x="-20.776" y="11.927" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="10.109" />
			</filter>
			<filter id="SVGVWaCgauB" width="79.731" height="81.505" x="-19.845" y="15.459" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="10.109" />
			</filter>
			<filter id="SVGPdjLxeeN" width="75.117" height="73.758" x="29.832" y="-11.552" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="9.606" />
			</filter>
			<filter id="SVGSbWx5bQW" width="78.135" height="78.758" x="-38.583" y="-16.253" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="8.706" />
			</filter>
			<filter id="SVGLIlv0dhR" width="78.877" height="77.539" x="8.107" y="-5.966" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="7.775" />
			</filter>
			<filter id="SVGEmd5stao" width="56.272" height="51.81" x="13.587" y="-18.488" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="6.957" />
			</filter>
			<filter id="SVGCvRGidom" width="70.856" height="69.306" x="-15.526" y="-31.297" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="5.876" />
			</filter>
			<filter id="SVGOR8Eqcgw" width="55.501" height="51.571" x="-14.168" y="20.964" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
				<feFlood floodOpacity="0" result="BackgroundImageFix" />
				<feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
				<feGaussianBlur result="effect1_foregroundBlur_2001_67" stdDeviation="7.273" />
			</filter>
			<mask id="SVGY0PXekXx" maskUnits="userSpaceOnUse">
				<use href="#SVGT9BAbb4m" />
				<path fill="url(#SVGOnedZoDA)" d="M32.447 0c.68 0 1.273.465 1.439 1.125a39 39 0 0 0 1.999 5.905q3.23 7.5 8.854 13.125q5.626 5.626 13.125 8.855a39 39 0 0 0 5.906 1.999c.66.166 1.124.758 1.124 1.438s-.464 1.273-1.125 1.439a39 39 0 0 0-5.905 1.999q-7.5 3.23-13.125 8.854q-5.625 5.626-8.854 13.125a39 39 0 0 0-2 5.906a1.485 1.485 0 0 1-1.438 1.124c-.68 0-1.272-.464-1.438-1.125a39 39 0 0 0-2-5.905q-3.227-7.5-8.854-13.125q-5.625-5.625-13.125-8.854a39 39 0 0 0-5.905-2A1.485 1.485 0 0 1 0 32.448c0-.68.465-1.272 1.125-1.438a39 39 0 0 0 5.905-2q7.5-3.228 13.125-8.854q5.626-5.624 8.855-13.125a39 39 0 0 0 1.999-5.905A1.485 1.485 0 0 1 32.447 0" />
			</mask>
		</defs>
	</g>
</svg>
,

    step: 3,
    title: "Fill in the details with Gemini",
    points: [
      "The worker fetches the job page and reads its own structured data first: JSON-LD, embedded state and the page title.",
      "Gemini is called only when the company or role still isn't certain, and its JSON answer is checked against a strict schema.",
      "The result is saved to your job and cached for 7 days, so the same link never needs a second call.",
    ],
    code: "src/lib/extraction/",
  },
];

const AUTO_MS = 4500;

export default function ScrapePipeline() {
  const [activeId, setActiveId] = useState(STEPS[0].id);
  const [autoPlay, setAutoPlay] = useState(true);
  const step = STEPS.find((s) => s.id === activeId) ?? STEPS[0];

  // Walk through the steps on a timer until the visitor picks one themselves.
  useEffect(() => {
    if (!autoPlay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveId((id) => STEPS[(STEPS.findIndex((s) => s.id === id) + 1) % STEPS.length].id);
    }, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  return (
    <div className="grid items-center gap-10 rounded-xl border-2 border-zinc-200/90 bg-[#1a1a1a] p-6 shadow-[5px_5px_0_0_#3f3f46] sm:p-8 lg:grid-cols-[auto_1fr] lg:gap-14">
      <div className="flex flex-col items-center gap-8">
        {/* Any click or key press on the relay hands control to the visitor. */}
        <div onPointerDown={() => setAutoPlay(false)} onKeyDown={() => setAutoPlay(false)} className="pb-6">
          <AgentRelay
            agents={STEPS}
            value={activeId}
            onChange={setActiveId}
            label="easyytodo"
            hubIcon={<Panda size={28} strokeWidth={2} />}
            width={400}
          />
        </div>

        {/* <button
          type="button"
          onClick={() => setAutoPlay((on) => !on)}
          className="inline-flex items-center gap-2 rounded-md border-2 border-zinc-600 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-app-accent hover:text-app-accent"
        >
          {autoPlay ? <Pause size={13} /> : <Play size={13} />}
          font size on the span: the global `button { font: inherit }` rule beats text-xs on the button
          <span className="text-xs">{autoPlay ? "Auto-playing · pause" : "Paused · play steps"}</span>
        </button> */}
      </div>

      {/* key restarts the swap-in animation whenever the step changes */}
      <div key={step.id} className="lp-swap min-w-0" aria-live="polite">
        <span
          className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold"
          style={{ borderColor: step.color, color: step.color }}
        >
          Step {step.step} of {STEPS.length} · {step.name}
        </span>

        <h3 className="mt-4 font-[family-name:var(--font-google-sans)] text-2xl font-normal sm:text-3xl">
          {step.title}
        </h3>

        <ol className="mt-5 space-y-3.5">
          {step.points.map((point, i) => (
            <li key={point} className="flex gap-3 text-sm leading-relaxed text-zinc-300">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold text-black"
                style={{ backgroundColor: step.color }}
              >
                {i + 1}
              </span>
              {point}
            </li>
          ))}
        </ol>

        <p className="mt-6 flex items-center gap-2 text-xs text-zinc-500">
          <FileCode2 size={14} className="shrink-0" />
          <code className="truncate">{step.code}</code>
        </p>
      </div>
    </div>
  );
}
