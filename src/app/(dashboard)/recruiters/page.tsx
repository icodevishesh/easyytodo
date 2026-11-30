import { Suspense } from "react";
import RecruiterView from "./components/RecruiterView";
import Skeleton from "@/app/(dashboard)/jobs/components/Skeleton";
import { roboto } from "@/app/(dashboard)/fonts";

export default function RecruitersPage() {
  return (
    <div className={`${roboto.className} flex flex-1 flex-col py-6`}>
      <Suspense fallback={<Skeleton />}>
        <RecruiterView />
      </Suspense>
    </div>
  );
}
