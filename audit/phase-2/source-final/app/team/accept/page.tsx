import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function AcceptInvitationPage({searchParams}:{searchParams:Promise<{token?:string}>}){
  const {token}=await searchParams;const supabase=await createClient();const{data:{user}}=await supabase.auth.getUser();
  if(!user)return <main className="basoulLogin"><section className="basoulLoginShell"><h1>Invitation sign-in required</h1><p className="basoulLoginLead">Open the invitation link from your email again to complete secure sign-in.</p></section></main>;
  if(!token)return <main className="basoulLogin"><section className="basoulLoginShell"><h1>Invalid invitation</h1><p className="basoulLoginLead">The invitation token is missing.</p></section></main>;
  const{error}=await supabase.rpc("accept_organization_invitation",{p_token:token});
  if(error)return <main className="basoulLogin"><section className="basoulLoginShell"><span className="basoulLoginKicker">BASOUL · TEAM ACCESS</span><h1>Invitation could not be accepted</h1><p className="basoulLoginLead">{error.message}</p><a className="button secondary" href="/login">Return to sign in</a></section></main>;
  redirect("/dashboard");
}
