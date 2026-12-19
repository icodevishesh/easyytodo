
"use client";

import { useEffect, useRef } from "react";

interface StudyTabTitleProps {
  isRunning: boolean;
  endTime: number | null;
  mode?: "stopwatch" | "countdown";
  startTime?: number | null;
}

export function useStudyTabTitle({
  isRunning,
  endTime,
  mode = "countdown",
  startTime = null,
}: StudyTabTitleProps) {
  const originalTitle = useRef<string | null>(null);

  useEffect(() => {
    if (originalTitle.current === null) {
      originalTitle.current = document.title;
    }

    const activeTarget = mode === "stopwatch" ? startTime : endTime;

    if (!isRunning || activeTarget === null) {
      document.title = originalTitle.current;
      return;
    }

    const updateTitle = () => {
      const totalSeconds =
        mode === "stopwatch"
          ? Math.max(0, Math.floor((Date.now() - activeTarget) / 1000))
          : Math.max(0, Math.ceil((activeTarget - Date.now()) / 1000));

      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;

      document.title = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    };

    updateTitle();

    const interval = setInterval(updateTitle, 1000);

    return () => {
      clearInterval(interval);
      if (originalTitle.current !== null) {
        document.title = originalTitle.current;
      }
    };
  }, [isRunning, endTime, mode, startTime]);
}
