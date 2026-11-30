import type { JobJson } from "@/lib/jobs/serialize";
import JobRow, { type JobRowActions } from "./JobRow";

export default function JobsTable({ jobs, ...actions }: { jobs: JobJson[] } & JobRowActions) {
  return (
    <div className="jt-card hidden overflow-x-auto md:block">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead>
          <tr className="border-b border-app-line text-xs uppercase tracking-wide text-zinc-500">
            <th className="px-4 py-3 font-medium">Company</th>
            <th className="px-4 py-3 font-medium">Role</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Applied</th>
            <th className="px-4 py-3 font-medium">Source</th>
            <th className="px-4 py-3 font-medium">Link</th>
            <th className="px-4 py-3 font-medium">Next step</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} {...actions} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
