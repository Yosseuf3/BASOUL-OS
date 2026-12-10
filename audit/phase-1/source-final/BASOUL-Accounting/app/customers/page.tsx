import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ContactForm } from "@/components/contact-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { op } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { redirect } from "next/navigation";

export default async function CustomersPage(){
  const locale=await getLocale(),ar=locale==="ar",t=op(locale);
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login"); if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:customers},{data:receivableAccount},{data:roleRows}]=await Promise.all([
    supabase.from("contacts").select("id,code,display_name,legal_name,type,tax_number,email,phone,address_line,city,region,postal_code,country,additional_number,is_active").eq("organization_id",organizationId).in("type",["customer","both"]).order("code"),
    supabase.from("accounts").select("id").eq("organization_id",organizationId).eq("account_class","receivables").limit(1).maybeSingle(),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId),
  ]);
  const roleCodes=(roleRows||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]).filter(Boolean).map(String);
  const canWrite=can(roleCodes,"sales.write");
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · ACCOUNTS RECEIVABLE</span><h1 style={{margin:0}}>{ar?"العملاء":"Customers"}</h1><div className="muted">{ar?"قائمة مستقلة للعملاء وبيانات التحصيل والاتصال الخاصة بهم.":"A dedicated customer directory for receivables and contact management."}</div></div><span className="badge">{customers?.length||0} {ar?"عميل":"customers"}</span></div>
    {canWrite?<ContactForm organizationId={organizationId} receivableAccountId={receivableAccount?.id||null} payableAccountId={null} locale={locale} fixedType="customer"/>:<div className="message">{t.common.readOnly}</div>}
    <section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>{t.common.code}</th><th>{t.common.name}</th><th>{t.contact.taxNumber}</th><th>{ar?"العنوان":"Address"}</th><th>{t.contact.contact}</th><th>{t.common.status}</th><th>{ar?"إدارة":"Manage"}</th></tr></thead><tbody>{(customers||[]).map((customer:any)=>{const address=[customer.address_line,customer.city,customer.region,customer.postal_code,customer.country].filter(Boolean).join("، ");return <tr key={customer.id}><td>{customer.code}</td><td><strong>{customer.display_name}</strong><div className="muted" style={{fontSize:12}}>{customer.legal_name||""}</div></td><td>{customer.tax_number||"—"}</td><td>{address||"—"}</td><td>{customer.email||customer.phone||"—"}</td><td><span className="badge">{customer.is_active?t.common.active:t.common.inactive}</span></td><td><Link className="tableAction" href={`/contacts/${customer.id}`}>{ar?"عرض / تعديل":"View / Edit"}</Link></td></tr>})}</tbody></table></section>
  </AppShell>;
}
