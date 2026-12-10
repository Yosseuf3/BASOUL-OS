import { createClient } from "@/lib/supabase/server";

export async function getCurrentMembership() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, appUserId: null, membership: null };

  const { data: appUser } = await supabase
    .from("app_users")
    .select("id")
    .eq("auth_user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!appUser) return { supabase, user, appUserId: null, membership: null };

  const { data: membership } = await supabase
    .from("organization_users")
    .select("organization_id,user_id,default_branch_id,is_active")
    .eq("user_id", appUser.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  return { supabase, user, appUserId: appUser.id, membership };
}
