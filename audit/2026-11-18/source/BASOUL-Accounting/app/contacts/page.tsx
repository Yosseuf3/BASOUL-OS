import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ContactForm } from "@/components/contact-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { op } from "@/lib/operational-i18n";
import { redirect } from "next/navigation";

export default async function ContactsPage() {
  const locale = await getLocale(); const ar = locale === "ar"; const t = op(locale);
  const { supabase, user, appUserId, membership } = await getCurrentMembership(); if (!user) redirect("/login");
  if (!membership || !appUserId) redirect("/onboarding");
  const [{ data: contacts }, { data: controlAccounts }, { data: roleRows }] = await Promise.all([
    supabase.from("contacts").select("id,code,display_name,legal_name,type,tax_number,email,phone,address_line,city,region,postal_code,country,additional_number,is_active").eq("organization_id", membership.organization_id).order("code"),
    supabase.from("accounts").select("id,code").eq("organization_id", membership.organization_id).in("code", ["1100", "2100"]),
    supabase.from("user_roles").select("roles(code)").eq("organization_id", membership.organization_id).eq("user_id", appUserId),
  ]);
  const roleCodes = (roleRows || []).flatMap((row) => { const roles = row.roles as { code?: string } | { code?: string }[] | null; if (!roles) return []; return Array.isArray(roles) ? roles.map((role) => role.code).filter(Boolean) : [roles.code].filter(Boolean); });
  const canWrite = roleCodes.some((code) => ["owner", "admin", "accountant"].includes(String(code)));
  const receivableAccountId = controlAccounts?.find((account) => account.code === "1100")?.id || null;
  const payableAccountId = controlAccounts?.find((account) => account.code === "2100")?.id || null;
  const typeLabel: Record<string,string> = { customer:t.contact.customer, supplier:t.contact.supplier, both:t.contact.both };
  return <AppShell>
    <div className="topline"><div><h1 style={{ margin: 0 }}>{t.contact.title}</h1><div className="muted">{t.contact.subtitle}</div></div><span className="badge">{contacts?.length || 0} {t.contact.count}</span></div>
    {canWrite ? <ContactForm organizationId={membership.organization_id} receivableAccountId={receivableAccountId} payableAccountId={payableAccountId} locale={locale} /> : <div className="message">{t.common.readOnly}</div>}
    <section className="panel tableWrap" style={{ marginTop: 18 }}><table className="table"><thead><tr><th>{t.common.code}</th><th>{t.common.name}</th><th>{t.common.type}</th><th>{t.contact.taxNumber}</th><th>{ar?"العنوان":"Address"}</th><th>{t.contact.contact}</th><th>{t.common.status}</th><th>{ar?"إدارة":"Manage"}</th></tr></thead><tbody>
      {(contacts || []).map((contact) => { const address=[contact.address_line,contact.city,contact.region,contact.postal_code,contact.country].filter(Boolean).join("، "); return <tr key={contact.id}><td>{contact.code}</td><td>{contact.display_name}<div className="muted" style={{ fontSize: 12 }}>{contact.legal_name}</div></td><td>{typeLabel[contact.type] || contact.type}</td><td>{contact.tax_number || "—"}</td><td>{address || "—"}{contact.additional_number&&<div className="muted" style={{fontSize:12}}>{ar?"الرقم الإضافي":"Additional no."}: {contact.additional_number}</div>}</td><td>{contact.email || contact.phone || "—"}</td><td><span className="badge">{contact.is_active ? t.common.active : t.common.inactive}</span></td><td><Link className="tableAction" href={`/contacts/${contact.id}`}>{ar?"عرض / تعديل":"View / Edit"}</Link></td></tr>; })}
    </tbody></table></section>
  </AppShell>;
}
