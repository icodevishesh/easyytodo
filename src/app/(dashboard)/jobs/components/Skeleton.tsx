export default function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="jt-card hidden overflow-hidden md:block">
        <div className="divide-y divide-app-line/60">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-6 px-4 py-4">
              <div className="h-4 w-32 animate-pulse rounded bg-app-soft" />
              <div className="h-4 w-28 animate-pulse rounded bg-app-soft" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-app-soft" />
              <div className="h-4 w-16 animate-pulse rounded bg-app-soft" />
              <div className="h-4 w-20 animate-pulse rounded bg-app-soft" />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="jt-card space-y-3 p-4">
            <div className="h-4 w-32 animate-pulse rounded bg-app-soft" />
            <div className="h-3 w-24 animate-pulse rounded bg-app-soft" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-app-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
