"use client";

import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton({locale,compact=false}:{locale:"ar"|"en";compact?:boolean}){
  const [busy,setBusy]=useState(false); const router=useRouter(); const ar=locale==="ar";
  async function signOut(){
    setBusy(true);
    const supabase=createClient();
    await supabase.auth.signOut();
    router.replace("/login"); router.refresh();
  }
  return <button type="button" className={compact?"basoulSignOut compact":"basoulSignOut"} onClick={signOut} disabled={busy} aria-label={ar?"تسجيل الخروج":"Sign out"}>
    <LogOut size={17}/><span>{busy?(ar?"جارٍ الخروج…":"Signing out…"):(ar?"تسجيل الخروج":"Sign out")}</span>
  </button>;
}
