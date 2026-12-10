import type { Metadata } from "next";
import { BasoulAIWorkspace } from "./basoul-ai-workspace";

export const metadata: Metadata = {
  title: "BASOUL AI",
  description: "Your governed AI workspace for the BASOUL ecosystem.",
};

export default function Home() {
  return <BasoulAIWorkspace authConfig={{
    url: process.env.BASOUL_CANONICAL_SUPABASE_URL ?? process.env.R1_SUPABASE_URL ?? "",
    publishableKey: process.env.BASOUL_CANONICAL_SUPABASE_PUBLISHABLE_KEY ?? process.env.R1_SUPABASE_PUBLISHABLE_KEY ?? "",
  }} />;
}
