import { AppShell } from "@/components/app-shell";
import { CompanyProfileForm, type CompanyProfile } from "@/components/company-profile-form";
import { ZatcaPhase1Card } from "@/components/zatca-phase1-card";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { redirect } from "next/navigation";

export default async function SettingsPage(){
  const locale=await getLocale(); const ar=locale==="ar"; const {supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user) redirect("/login"); if(!membership||!appUserId) redirect("/onboarding");
  const [{data:org},{data:roles},{data:readiness}]=await Promise.all([
    supabase.from("organizations").select("id,legal_name,display_name,tax_number,commercial_registration,address_line,city,region,country,phone,email,website,logo_url,invoice_footer,base_currency,timezone,zatca_phase1_enabled").eq("id",membership.organization_id).single(),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",membership.organization_id).eq("user_id",appUserId),
    supabase.rpc("zatca_phase1_readiness",{p_organization_id:membership.organization_id})
  ]);
  const codes=(roles||[]).flatMap((r)=>{const x=r.roles as {code?:string}|{code?:string}[]|null;return !x?[]:Array.isArray(x)?x.map(y=>y.code):[x.code]}).filter(Boolean);
  const canAdmin=codes.some(c=>["owner","admin"].includes(String(c)));
  return <AppShell><div className="pageHeading"><div><span className="eyebrow">{ar?"الإعدادات":"SETTINGS"}</span><h1>{ar?"إعدادات المنشأة":"Company settings"}</h1><p>{ar?"إدارة الهوية والبيانات التي تظهر في المستندات والفواتير.":"Manage the identity and business data shown across documents and invoices."}</p></div></div>{canAdmin&&org?<><CompanyProfileForm profile={org as CompanyProfile} locale={locale}/><ZatcaPhase1Card organizationId={org.id} readiness={(readiness||{enabled:false,seller_legal_name_ok:false,seller_vat_number_ok:false,seller_address_ok:false,ready:false}) as any} locale={locale}/></>:<div className="message">{ar?"هذه الصفحة متاحة للمالك والمدير فقط.":"Only owners and administrators can edit company settings."}</div>}</AppShell>;
}
