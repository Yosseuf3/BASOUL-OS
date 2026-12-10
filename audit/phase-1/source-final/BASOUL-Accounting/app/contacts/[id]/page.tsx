import { AppShell } from "@/components/app-shell";
import { ContactEditForm } from "@/components/contact-edit-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { notFound, redirect } from "next/navigation";

export default async function ContactDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getLocale();
  const ar = locale === "ar";
  const { supabase, user, appUserId, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership || !appUserId) redirect("/onboarding");

  const [{ data: contact }, { data: roleRows }] = await Promise.all([
    supabase.from("contacts").select("id,organization_id,type,code,legal_name,display_name,tax_number,email,phone,address_line,city,region,postal_code,country,additional_number,is_active").eq("id", id).eq("organization_id", membership.organization_id).maybeSingle(),
    supabase.from("user_roles").select("roles(code)").eq("organization_id", membership.organization_id).eq("user_id", appUserId),
  ]);
  if (!contact) notFound();

  const roleCodes = (roleRows || []).flatMap((row) => {
    const roles = row.roles as { code?: string } | { code?: string }[] | null;
    if (!roles) return [];
    return Array.isArray(roles) ? roles.map((r) => r.code).filter(Boolean) : [roles.code].filter(Boolean);
  });
  const canWrite = roleCodes.some((code) => ["owner", "admin", "accountant"].includes(String(code)));

  return <AppShell>
    <div className="pageHeading"><div><span className="eyebrow">{ar ? "جهة التعامل" : "CONTACT"}</span><h1>{contact.display_name}</h1><p>{ar ? "عرض وتعديل بيانات العميل أو المورد والعنوان والحالة." : "View and edit customer/supplier details, address and status."}</p></div></div>
    <ContactEditForm contact={contact} locale={locale} canWrite={canWrite} />
  </AppShell>;
}
