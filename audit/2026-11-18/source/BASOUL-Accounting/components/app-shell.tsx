import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/locale";
import { getCurrentMembership } from "@/lib/current-membership";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SignOutButton } from "@/components/sign-out-button";
import { BasoulDesktopNavigation, BasoulMobileNavigation } from "@/components/basoul-mobile-navigation";

const BASOUL_PRIMARY_LOGO = "https://raw.githubusercontent.com/Yosseuf3/BASOUL-OS/38d91f6856287b7075473ad75e2765224c2ca7e2/brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png";
const PRODUCT_VERSION = "1.8.0-alpha.1";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const { supabase, user, appUserId, membership } = await getCurrentMembership();
  if(!user)redirect("/login");
  if(!membership||!appUserId)redirect("/onboarding");
  const[{locale,dictionary:t},{data:org},{data:roleRows}]=await Promise.all([
    getDictionary(),
    supabase.from("organizations").select("display_name,legal_name,logo_url").eq("id",membership.organization_id).single(),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",membership.organization_id).eq("user_id",appUserId)
  ]);
  const ar=locale==="ar";
  const roleCodes=(roleRows||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]).filter(Boolean);
  const canManageTeam=roleCodes.some((c:string)=>["owner","admin"].includes(c));
  const nav=[
    {href:"/dashboard",label:ar?"لوحة القيادة":"Command center",icon:"dashboard",group:ar?"الرئيسية":"Overview"},
    {href:"/accounts",label:t.accounts,icon:"accounts",group:ar?"المالية":"Finance"},
    {href:"/journals",label:ar?"القيود اليومية":"Manual journals",icon:"accounts",group:ar?"المالية":"Finance"},
    {href:"/financial-position",label:ar?"قائمة المركز المالي":"Statement of financial position",icon:"accounts",group:ar?"المالية":"Finance"},
    {href:"/expenses",label:ar?"المصروفات":"Expenses",icon:"payments",group:ar?"المالية":"Finance"},
    {href:"/receipts",label:t.receipts,icon:"receipts",group:ar?"المالية":"Finance"},
    {href:"/payments",label:ar?"سندات الصرف":"Disbursement vouchers",icon:"payments",group:ar?"المالية":"Finance"},
    {href:"/customers",label:ar?"العملاء":"Customers",icon:"contacts",group:ar?"العمل":"Business"},
    {href:"/suppliers",label:ar?"الموردون":"Suppliers",icon:"contacts",group:ar?"العمل":"Business"},
    {href:"/items",label:ar?"المنتجات والخدمات":"Products & services",icon:"items",group:ar?"العمل":"Business"},
    {href:"/quotes",label:ar?"عروض الأسعار":"Quotes",icon:"quotes",group:ar?"المبيعات":"Sales"},
    {href:"/orders",label:ar?"أوامر البيع":"Sales orders",icon:"orders",group:ar?"المبيعات":"Sales"},
    {href:"/sales",label:t.sales,icon:"sales",group:ar?"المبيعات":"Sales"},
    {href:"/sales-returns",label:ar?"مرتجعات المبيعات":"Sales returns",icon:"credits",group:ar?"المبيعات":"Sales"},
    {href:"/credit-notes",label:ar?"إشعارات دائنة ومدينة":"Credit & debit notes",icon:"credits",group:ar?"المبيعات":"Sales"},
    {href:"/purchases",label:t.purchases,icon:"purchases",group:ar?"المشتريات":"Purchases"},
    {href:"/reports",label:ar?"التقارير المالية":"Financial reports",icon:"vat",group:ar?"التقارير":"Reports"},
    {href:"/vat-report",label:ar?"تقرير ضريبة القيمة المضافة":"VAT report",icon:"vat",group:ar?"التقارير":"Reports"},
    ...(canManageTeam?[{href:"/team",label:ar?"الفريق والصلاحيات":"Team & access",icon:"team",group:ar?"النظام":"System"}]:[]),
    {href:"/settings",label:ar?"إعدادات المنشأة":"Company settings",icon:"settings",group:ar?"النظام":"System"}
  ];
  const navItems=nav.map(({href,label,icon,group})=>({href,label,icon,group}));
  return <div className="shell basoulShell" data-locale={locale}>
    <aside className="sidebar">
      <div className="basoulProductLockup basoulApprovedLockup" aria-label="BASOUL Accounting"><img src={BASOUL_PRIMARY_LOGO} alt="BASOUL" /></div>
      <div className="workspaceLabel">{ar?"مساحة العمل":"WORKSPACE"}</div>
      <div className="companyIdentity">{org?.logo_url?<img className="companyMark" src={org.logo_url} alt=""/>:<div className="companyMarkFallback">{(org?.display_name||"B").charAt(0).toUpperCase()}</div>}<div><div className="brand">{org?.display_name||t.appName}</div><div className="sidebarCaption">{org?.legal_name||t.version}</div></div></div>
      <BasoulDesktopNavigation nav={navItems}/>
      <div className="sidebarFooter"><LanguageSwitcher locale={locale} label={t.language}/><SignOutButton locale={locale}/><div className="productStamp"><span className="liveDot"/> BASOUL Accounting · v{PRODUCT_VERSION}</div></div>
      <BasoulMobileNavigation nav={navItems} locale={locale} organizationName={org?.display_name||t.appName} organizationLogo={org?.logo_url} version={PRODUCT_VERSION}/>
    </aside>
    <main className="content"><div className="ambientGrid" aria-hidden="true"/><div className="contentInner">{children}</div></main>
  </div>;
}
