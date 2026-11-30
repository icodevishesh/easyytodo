import { redirect } from "next/navigation";

// The profile page has been merged into Settings. Keep this route as a redirect
// so existing links/bookmarks still land somewhere sensible.
export default function ProfilePage() {
  redirect("/settings");
}
