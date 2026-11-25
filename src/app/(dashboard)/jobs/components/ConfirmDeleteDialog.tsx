import type { JobJson } from "@/lib/jobs/serialize";
import Dialog from "./Dialog";

export default function ConfirmDeleteDialog({
  job,
  onCancel,
  onConfirm,
}: {
  job: JobJson | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = "confirm-delete-title";

  return (
    <Dialog open={job !== null} onClose={onCancel} titleId={titleId} widthClassName="max-w-[400px]">
      <h2 id={titleId} className="text-lg font-semibold">
        Delete this job?
      </h2>
      {job && (
        <p className="mt-2 text-sm text-zinc-400">
          <span className="font-medium text-[var(--app-text)]">
            {job.company ?? "Untitled"} · {job.role ?? "—"}
          </span>
          <br />
          You&apos;ll have 10 seconds to undo this from a toast after deleting.
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="jt-button-ghost cursor-pointer" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="jt-button-danger cursor-pointer border-red-500 bg-red-500 text-white hover:border-red-600 hover:bg-red-600 hover:text-white"
          onClick={onConfirm}
        >
          Delete
        </button>
      </div>
    </Dialog>
  );
}
