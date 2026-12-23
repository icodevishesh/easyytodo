"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies text, falling back to a hidden textarea where the Clipboard API isn't available. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  }
}

/** A code/command block with a copy button. This is the only place on the docs page that uses the mono font. */
export default function CodeBlock({ children }: { children: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onCopy = async () => {
    if (!(await copyText(children))) return;
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="group relative mt-3">
      <pre className="overflow-x-auto rounded-md border border-zinc-700 bg-[#111] py-3 pl-4 pr-24 font-[family-name:var(--font-geist-mono)] text-[13px] leading-relaxed text-zinc-200">
        <code>{children}</code>
      </pre>
      <button
        type="button"
        onClick={onCopy}
        aria-label={copied ? "Copied to clipboard" : "Copy to clipboard"}
        className={`absolute right-2 top-2 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
          copied
            ? "border-app-accent bg-app-accent text-black"
            : "border-zinc-600 bg-[#1a1a1a] text-zinc-300 hover:border-app-accent hover:text-app-accent"
        }`}
      >
        {copied ? <Check size={13} strokeWidth={3} /> : <Copy size={13} />}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}
