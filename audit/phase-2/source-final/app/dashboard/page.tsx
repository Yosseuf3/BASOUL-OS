import Link from "next/link";
import { Activity, CircleDollarSign, Landmark, ShieldCheck, WalletCards } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { FinancialSummaryChart } from "@/components/financial-summary-chart";
import { getCurrentMembership } from "@/lib/current-membership";
import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/locale";
import { formatMoney } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const { supabase, user, appUserId, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (!membership || !appUserId) redirect("/onboarding");
  const organizationId = membership.organization_id;
  const { locale, dictionary: t } = await getDictionary();
  const ar = locale === "ar";
  const [{ data: org }, { data: accounts }, { data: trial }, { data: inventoryAlerts }] = await Promise.all([
    supabase.from("organizations").select("display_name,base_currency").eq("id", organizationId).single(),
    supabase.from("accounts").select("id,code,account_class").eq("organization_id", organizationId),
    supabase.from("trial_balance_v").select("account_code,type,total_debit,total_credit,net_balance").eq("organization_id", organizationId),
    supabase.from("inventory_availability_v").select("item_id,sku,name_en,name_ar,uom,available_qty,alert_status,suggested_order_qty").eq("organization_id", organizationId).neq("alert_status", "healthy").order("available_qty", { ascending: true }).limit(8),
  ]);
  const rows = trial || [];
  const totalDebit = rows.reduce((sum, row) => sum + Number(row.total_debit || 0), 0);
  const totalCredit = rows.reduce((sum, row) => sum + Number(row.total_credit || 0), 0);
  const revenue = rows.filter((row) => row.type === "revenue").reduce((sum, row) => sum + Number(row.total_credit || 0) - Number(row.total_debit || 0), 0);
  const expenses = rows.filter((row) => row.type === "expense").reduce((sum, row) => sum + Number(row.total_debit || 0) - Number(row.total_credit || 0), 0);
  const accountCodesFor = (classes: string[], fallbackCode: string) => {
    const classified = new Set((accounts || []).filter((account) => account.account_class && classes.includes(account.account_class)).map((account) => account.code));
    if (!classified.size) classified.add(fallbackCode);
    return classified;
  };
  const cashBankCodes = accountCodesFor(["cash", "banks"], "1000");
  const receivableCodes = accountCodesFor(["receivables"], "1100");
  const payableCodes = accountCodesFor(["payables"], "2100");
  const cashBank = rows.filter((row) => cashBankCodes.has(row.account_code)).reduce((sum, row) => sum + Number(row.net_balance || 0), 0);
  const accountsReceivable = rows.filter((row) => receivableCodes.has(row.account_code)).reduce((sum, row) => sum + Number(row.net_balance || 0), 0);
  const accountsPayable = rows.filter((row) => payableCodes.has(row.account_code)).reduce((sum, row) => sum + Number(row.total_credit || 0) - Number(row.total_debit || 0), 0);
  const vatOutput = rows.filter((row) => row.account_code === "2200").reduce((sum, row) => sum + Number(row.total_credit || 0) - Number(row.total_debit || 0), 0);
  const vatInput = rows.filter((row) => row.account_code === "1200").reduce((sum, row) => sum + Number(row.total_debit || 0) - Number(row.total_credit || 0), 0);
  const vatPayable = vatOutput - vatInput;
  const netProfit = revenue - expenses;
  const currency = org?.base_currency || "SAR";
  const money = (value: number) => formatMoney(value, currency, locale);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.001;
  const alertCount = inventoryAlerts?.length || 0;
  const liquidityHealthy = cashBank >= Math.max(accountsPayable, 0);
  const profitabilityHealthy = netProfit >= 0;
  const healthScore = Math.max(0, Math.min(100, 100 - alertCount * 8 - (isBalanced ? 0 : 22) - (liquidityHealthy ? 0 : 12) - (profitabilityHealthy ? 0 : 10)));
  const status = (x: string) => ar ? (x === "out_of_stock" ? "نفد المخزون" : x === "critical" ? "مخزون حرج" : "إعادة طلب") : (x === "out_of_stock" ? "Out of stock" : x === "critical" ? "Critical" : "Reorder");
  const chartItems = [
    {label:ar?"الإيرادات":"Revenue",value:revenue,display:money(revenue)},
    {label:ar?"المصروفات":"Expenses",value:expenses,display:money(expenses)},
    {label:ar?"السيولة":"Cash & banks",value:cashBank,display:money(cashBank)},
    {label:ar?"العملاء":"Receivables",value:accountsReceivable,display:money(accountsReceivable)},
    {label:ar?"الموردون":"Payables",value:accountsPayable,display:money(accountsPayable)},
    {label:ar?"صافي الربح":"Net profit",value:netProfit,display:money(netProfit)},
  ];
  const attention = [
    {rank:"01",title:alertCount?(ar?`${alertCount} إشارة مخزون تحتاج متابعة`:`${alertCount} inventory signals need attention`):(ar?"المخزون تحت السيطرة":"Inventory is under control"),detail:alertCount?(ar?"راجع الأصناف الحرجة وكميات إعادة الطلب المقترحة.":"Review critical items and suggested reorder quantities."):(ar?"لا توجد نواقص أو تنبيهات حرجة حاليًا.":"No shortages or critical alerts right now."),tone:alertCount?"warn":"good"},
    {rank:"02",title:accountsReceivable>0?(ar?"ذمم مدينة تحتاج متابعة تحصيل":"Receivables require collection follow-up"):(ar?"لا توجد ذمم مدينة معلقة":"No outstanding receivables"),detail:accountsReceivable>0?money(accountsReceivable):(ar?"التحصيل متوازن حاليًا.":"Collections are currently clear."),tone:accountsReceivable>0?"info":"good"},
    {rank:"03",title:!isBalanced?(ar?"ميزان المراجعة يحتاج تدخلاً":"Trial balance requires attention"):vatPayable>0?(ar?"التزام ضريبي مستحق للمراجعة":"VAT position requires review"):(ar?"الضبط المحاسبي مستقر":"Accounting control is stable"),detail:!isBalanced?(ar?"راجع القيود قبل أي إقفال أو تقرير.":"Review postings before any close or reporting."):vatPayable>0?money(vatPayable):(ar?"الدفاتر متوازنة ولا توجد إشارة ضريبية حرجة.":"Books are balanced with no critical VAT signal."),tone:!isBalanced?"warn":vatPayable>0?"violet":"good"},
  ];
  const legacy = <>
    <div className="topline"><div><h1 style={{ margin: 0 }}>{org?.display_name || t.dashboard}</h1><div className="muted">{t.executiveOverview}</div></div><span className="badge">{currency}</span></div>
    <section className="grid"><div className="metric"><span className="muted">{t.revenue}</span><strong>{money(revenue)}</strong></div><div className="metric"><span className="muted">{t.expenses}</span><strong>{money(expenses)}</strong></div><div className="metric"><span className="muted">{t.netProfit}</span><strong>{money(netProfit)}</strong></div><div className="metric"><span className="muted">{t.cashBank}</span><strong>{money(cashBank)}</strong></div><div className="metric"><span className="muted">{t.accountsReceivable}</span><strong>{money(accountsReceivable)}</strong></div><div className="metric"><span className="muted">{t.accountsPayable}</span><strong>{money(accountsPayable)}</strong></div><div className="metric"><span className="muted">{t.vatPayable}</span><strong>{money(vatPayable)}</strong></div><div className="metric"><span className="muted">{t.trialBalance}</span><strong>{isBalanced?t.balanced:t.review}</strong></div><div className="metric"><span className="muted">{t.accountCount}</span><strong>{new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-SA").format(accounts?.length || 0)}</strong></div></section>
    <FinancialSummaryChart title={ar?"ملخص الحالة المالية":"Financial position summary"} subtitle={ar?"مقارنة مباشرة لأهم مؤشرات المنشأة من دفتر الأستاذ الحالي.":"A direct comparison of the company’s key ledger indicators."} items={chartItems}/>
    <section className="panel" style={{ marginTop: 18 }}><div className="sectionHeading"><div><span className="eyebrow">BASOUL · INVENTORY SIGNALS</span><h2 style={{ margin: "4px 0" }}>{ar ? "تنبيهات المخزون" : "Inventory alerts"}</h2><div className="muted">{ar ? "تعتمد على المتاح للبيع بعد خصم الكميات المحجوزة في أوامر البيع المؤكدة." : "Based on sellable availability after confirmed sales-order reservations."}</div></div><Link className="tableAction" href="/items">{ar ? "إدارة المخزون" : "Manage inventory"}</Link></div>{alertCount ? <div className="tableWrap"><table className="table"><thead><tr><th>SKU</th><th>{ar ? "الصنف" : "Item"}</th><th>{ar ? "المتاح" : "Available"}</th><th>{ar ? "الحالة" : "Status"}</th><th>{ar ? "طلب مقترح" : "Suggested order"}</th></tr></thead><tbody>{(inventoryAlerts || []).map((x: any) => <tr key={x.item_id}><td>{x.sku}</td><td>{ar ? (x.name_ar || x.name_en) : x.name_en}</td><td>{Number(x.available_qty)} {x.uom}</td><td><span className="badge">{status(x.alert_status)}</span></td><td>{Number(x.suggested_order_qty)} {x.uom}</td></tr>)}</tbody></table></div> : <div className="message">{ar ? "لا توجد تنبيهات مخزون حاليًا." : "No inventory alerts right now."}</div>}</section>
    <section className="panel" style={{ marginTop: 18 }}><h2>{t.accountingCore}</h2><p className="muted">{t.coreDescription}</p></section>
  </>;
  return <AppShell><div className="dashboardMobileLegacy">{legacy}</div><div className="dashboardDesktopV2 financeOsGrammar" data-ui-version="basoul-accounting-1.5.1">
    <header className="financeTopbar"><div><span className="financeKicker">BASOUL · EXECUTIVE FINANCE</span><h1>{ar ? "لوحة القيادة المالية" : "Financial command center"}</h1><p>{ar ? "رؤية مالية هادئة وواضحة مبنية لاتخاذ القرار." : "A calm, decision-ready view of financial performance and control."}</p></div><div className="financeTopbarActions"><span className="financeBuildProof">BASOUL Accounting · v1.5.1</span><Link href="/sales" className="financeAction primary">{ar ? "فاتورة جديدة" : "New invoice"}</Link><Link href="/vat-report" className="financeAction">{ar ? "تقرير الضريبة" : "VAT report"}</Link></div></header>
    <section className="financeHero"><div className="financeHeroCopy"><span>EXECUTIVE FINANCIAL PULSE</span><h2>{ar ? "الوضع المالي تحت السيطرة" : "Financial position under control"}</h2><p>{ar ? "راقب السيولة والربحية والتحصيل والالتزامات من مساحة تنفيذية واحدة." : "Monitor liquidity, profitability, collections and obligations from one executive surface."}</p><div className="financeHeroTags"><i>{isBalanced?(ar?"الدفاتر متوازنة":"Books balanced"):(ar?"الدفاتر تحتاج مراجعة":"Books need review")}</i><i>{alertCount?`${alertCount} ${ar?"إشارات مخزون":"inventory signals"}`:(ar?"لا إشارات مخزون":"No inventory signals")}</i><i>{currency}</i></div></div><div className="financeHeroOrb" style={{ "--score": `${healthScore * 3.6}deg` } as React.CSSProperties}><div><strong>{healthScore}%</strong><span>{ar ? "الصحة المالية" : "FINANCIAL HEALTH"}</span></div></div></section>
    <section className="financeCardGrid"><article className="financeSignalCard accent-blue"><div className="financeCardIcon"><Landmark /></div><span>LIQUIDITY</span><strong>{money(cashBank)}</strong><h3>{ar ? "السيولة المتاحة" : "Available liquidity"}</h3><p>{liquidityHealthy?(ar?"السيولة تغطي الالتزامات الحالية.":"Liquidity covers current obligations."):(ar?"راقب التدفقات النقدية والالتزامات قصيرة الأجل.":"Monitor cash flow and short-term obligations.")}</p></article><article className="financeSignalCard accent-cyan"><div className="financeCardIcon"><Activity /></div><span>PROFIT</span><strong>{money(netProfit)}</strong><h3>{ar?"صافي الربح":"Net profit"}</h3><p>{profitabilityHealthy?(ar?"الأداء التشغيلي موجب في الوضع الحالي.":"Operating performance is positive at the current position."):(ar?"المصروفات تتجاوز الإيرادات وتحتاج مراجعة.":"Expenses exceed revenue and need review.")}</p></article><article className="financeSignalCard accent-violet"><div className="financeCardIcon"><ShieldCheck /></div><span>VAT & CONTROL</span><strong>{money(vatPayable)}</strong><h3>{ar?"المركز الضريبي":"VAT position"}</h3><p>{isBalanced?(ar?"الدفاتر متوازنة والمركز الضريبي ظاهر بوضوح.":"Books are balanced and the VAT position is visible."):(ar?"أولوية المراجعة هي اتزان القيود قبل الاعتماد.":"Priority is restoring ledger balance before reliance.")}</p></article></section>
    <FinancialSummaryChart title={ar?"ملخص الحالة المالية":"Financial position summary"} subtitle={ar?"مقارنة مرئية مباشرة بين الإيرادات والمصروفات والسيولة والذمم والربحية.":"A visual comparison of revenue, expenses, liquidity, receivables, payables and profitability."} items={chartItems}/>
    <section className="financeLowerGrid"><article className="financeDecisionPanel"><header><div><span>EXECUTION</span><h3>{ar ? "ما يحتاج انتباهك الآن" : "What needs attention now"}</h3></div><Link href="/accounts">{ar?"دليل الحسابات":"Accounts"}</Link></header>{attention.map((item)=><div className="financeDecisionRow" key={item.rank}><span className="financeDecisionRank">{item.rank}</span><div><b>{item.title}</b><small>{item.detail}</small></div><i className={`financeStatusDot ${item.tone}`} /></div>)}</article><article className="financeControlPanel"><header><div><span>FINANCIAL CONTROL</span><h3>{ar?"ضبط الدفاتر":"Financial control"}</h3></div><WalletCards size={20}/></header><div className={`financeBalanceState ${isBalanced?"good":"warn"}`}>{isBalanced?t.balanced:t.review}</div><div className="financeControlGrid"><div><span>{ar?"إجمالي المدين":"Total debit"}</span><strong>{money(totalDebit)}</strong></div><div><span>{ar?"إجمالي الدائن":"Total credit"}</span><strong>{money(totalCredit)}</strong></div><div><span>{t.accountsReceivable}</span><strong>{money(accountsReceivable)}</strong></div><div><span>{t.accountsPayable}</span><strong>{money(accountsPayable)}</strong></div></div></article></section>
    <section className="financeInventoryPanel"><header><div><span>BASOUL · INVENTORY SIGNALS</span><h3>{ar?"إشارات المخزون":"Inventory signals"}</h3></div><Link href="/items">{ar?"إدارة المخزون":"Manage inventory"}</Link></header>{alertCount?<div className="tableWrap"><table className="table"><thead><tr><th>SKU</th><th>{ar?"الصنف":"Item"}</th><th>{ar?"المتاح":"Available"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"طلب مقترح":"Suggested order"}</th></tr></thead><tbody>{(inventoryAlerts||[]).map((x:any)=><tr key={x.item_id}><td>{x.sku}</td><td>{ar?(x.name_ar||x.name_en):x.name_en}</td><td>{Number(x.available_qty)} {x.uom}</td><td><span className="badge">{status(x.alert_status)}</span></td><td>{Number(x.suggested_order_qty)} {x.uom}</td></tr>)}</tbody></table></div>:<div className="financeStableState"><CircleDollarSign size={20}/><div><strong>{ar?"لا توجد إشارات تشغيلية حرجة":"No critical operating signals"}</strong><small>{ar?"المخزون مستقر ولا توجد حاجة لتدخل فوري.":"Inventory is stable and no immediate intervention is required."}</small></div></div>}</section>
  </div></AppShell>;
}
