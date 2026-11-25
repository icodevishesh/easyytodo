import { Roboto } from "next/font/google";

/** Scoped to the Job Tracker and Logs pages only — the rest of the app keeps its default font. */
export const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});
