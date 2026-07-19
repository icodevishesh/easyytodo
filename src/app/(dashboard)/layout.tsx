import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import DashboardProvider from "@/app/(dashboard)/dashboard-provider";
import DashboardLayoutUI from "@/app/(dashboard)/dashboard-layout-ui";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const displayName: string = session.name || session.email || "";

  return (
    <DashboardProvider
      userId={session.userId}
      userEmail={session.email ?? ""}
      userName={displayName}
    >
      <DashboardLayoutUI>{children}</DashboardLayoutUI>
    </DashboardProvider>
  );
}
