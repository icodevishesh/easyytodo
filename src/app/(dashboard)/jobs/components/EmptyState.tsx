import { Briefcase } from "lucide-react";

export default function EmptyState() {
  return (
    <div className="jt-card flex min-h-56 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <Briefcase size={28} className="text-zinc-500" aria-hidden />
      <p className="font-medium text-zinc-300">No applications yet</p>
      <p className="max-w-sm text-sm text-zinc-500">
        Paste a job link in the box above and it&apos;ll show up here instantly — the details fill in automatically.
      </p>
    </div>
  );
}
