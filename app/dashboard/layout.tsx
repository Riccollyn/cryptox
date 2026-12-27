import { requireCurrentUser } from "../auth";
import { DashboardIdentityProvider } from "./identity";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCurrentUser("/dashboard");
  return <DashboardIdentityProvider name={user.displayName}>{children}</DashboardIdentityProvider>;
}
