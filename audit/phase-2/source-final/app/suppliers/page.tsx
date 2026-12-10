import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ContactForm } from "@/components/contact-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { op } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { redirect } from "next/navigation";

export default async function SuppliersPage(){
  const locale=await getLocale(),ar=locale==="ar",t=op(locale);
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login"); if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:suppliers},{data:payableAccount},{data:roleRows}]=await Promise.all([
    supabase.from("contacts").select("id,code,display_name,legal_name,type,tax_number,email,phone,address_line,city,region,postal_code,country,additional_number,is_active").eq("organization_id",organizationId).in("type",["supplier","both"]).order("code"),
    supabase.from("accounts").select("id").eq("organization_id",organizationId).eq("account_class","payables").limit(1).maybeSingle(),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId),
  ]);
  const roleCodes=(roleRows||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]).filter(Boolean).map(String);
  const canWrite=can(roleCodes,"purchases.write");
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · ACCOUNTS PAYABLE</span><h1 style={{margin:0}}>{ar?"الموردون":"Suppliers"}</h1><div className="muted">{ar?"قائمة مستقلة للموردين وبيانات السداد والاتصال الخاصة بهم.":"A dedicated supplier directory for payables and contact management."}</div></div><span className="badge">{suppliers?.length||0} {ar?"مورد":"suppliers"}</span></div>
    {canWrite?<ContactForm organizationId={organizationId} receivableAccountId={null} payableAccountId={payableAccount?.id||null} locale={locale} fixedType="supplier"/>:<div className="message">{t.common.readOnly}</div>}
    <section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>{t.common.code}</th><th>{t.common.name}</th><th>{t.contact.taxNumber}</th><th>{ar?"العنوان":"Address"}</th><th>{t.contact.contact}</th><th>{t.common.status}</th><th>{ar?"إدارة":"Manage"}</th></tr></thead><tbody>{(suppliers||[]).map((supplier:any)=>{const address=[supplier.address_line,supplier.city,supplier.region,supplier.postal_code,supplier.country].filter(Boolean).join("، ");return <tr key={supplier.id}><td>{supplier.code}</td><td><strong>{supplier.display_name}</strong><div className="muted" style={{fontSize:12}}>{supplier.legal_name||""}</div></td><td>{supplier.tax_number||"—"}</td><td>{address||"—"}</td><td>{supplier.email||supplier.phone||"—"}</td><td><span className="badge">{supplier.is_active?t.common.active:t.common.inactive}</span></td><td><Link className="tableAction" href={`/contacts/${supplier.id}`}>{ar?"عرض / تعديل":"View / Edit"}</Link></td></tr>})}</tbody></table></section>
  </AppShell>;
}
