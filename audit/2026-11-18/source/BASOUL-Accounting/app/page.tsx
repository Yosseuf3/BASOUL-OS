import { redirect } from "next/navigation";
import { getCurrentMembership } from "@/lib/current-membership";

export default async function HomePage() {
  const { user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");

  redirect(membership ? "/dashboard" : "/onboarding");
}
