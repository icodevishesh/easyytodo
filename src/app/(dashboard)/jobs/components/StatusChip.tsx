import type { JobStatus } from "@/lib/jobs/types";
import { STATUS_LABELS } from "../lib/status";

export default function StatusChip({ status }: { status: JobStatus }) {
  return <span className={`jt-chip jt-chip-${status}`}>{STATUS_LABELS[status]}</span>;
}
