export default function FollowUpBanner({ count, onReview }: { count: number; onReview: () => void }) {
  if (count <= 0) return null;

  return (
    <div className="jt-banner flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">
        <strong>{count}</strong> application{count === 1 ? "" : "s"} {count === 1 ? "has" : "have"} had no reply for
        10+ days. Consider sending a follow-up.
      </p>
      <button type="button" className="jt-button-secondary shrink-0 cursor-pointer" onClick={onReview}>
        Review follow-ups
      </button>
    </div>
  );
}
