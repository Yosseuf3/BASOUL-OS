export type Locale = "ar" | "en";

export const dictionaries = {
  en: {
    appName: "BASOUL ACCOUNTING", version: "v0.6 Arabic Foundation", dashboard: "Dashboard", accounts: "Chart of Accounts", contacts: "Customers & Suppliers", sales: "Sales Invoices", receipts: "Receipts", purchases: "Purchase Invoices", payments: "Supplier Payments", language: "العربية", executiveOverview: "Executive accounting overview", revenue: "Revenue", expenses: "Expenses", netProfit: "Net profit", cashBank: "Cash / Bank", accountsReceivable: "Accounts receivable", accountsPayable: "Accounts payable", vatPayable: "VAT payable", accountCount: "Accounts", trialBalance: "Trial balance", balanced: "Balanced", review: "Review", accountingCore: "Accounting Core v0.4", coreDescription: "Ledger, VAT, payments, credit notes, reversals, opening balances, period locks, bank reconciliation and audit controls are connected and ready for application workflows.",
  },
  ar: {
    appName: "بسول للمحاسبة", version: "v0.6 دعم اللغة العربية", dashboard: "لوحة التحكم", accounts: "دليل الحسابات", contacts: "العملاء والموردون", sales: "فواتير المبيعات", receipts: "سندات القبض", purchases: "فواتير المشتريات", payments: "مدفوعات الموردين", language: "English", executiveOverview: "نظرة تنفيذية على الوضع المحاسبي", revenue: "الإيرادات", expenses: "المصروفات", netProfit: "صافي الربح", cashBank: "النقد والبنوك", accountsReceivable: "الذمم المدينة", accountsPayable: "الذمم الدائنة", vatPayable: "ضريبة القيمة المضافة المستحقة", accountCount: "عدد الحسابات", trialBalance: "ميزان المراجعة", balanced: "متوازن", review: "يحتاج مراجعة", accountingCore: "المحرك المحاسبي v0.4", coreDescription: "دفتر الأستاذ، ضريبة القيمة المضافة، المدفوعات، الإشعارات الدائنة، القيود العكسية، الأرصدة الافتتاحية، إقفال الفترات، التسويات البنكية وسجل التدقيق مترابطة وجاهزة لتشغيل النظام.",
  },
} as const;

export function normalizeLocale(value?: string | null): Locale { return value === "ar" ? "ar" : "en"; }
export function formatMoney(value: number, currency: string, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-SA", { style: "currency", currency, maximumFractionDigits: 2 }).format(Math.abs(value));
}
export function formatDate(value: string | Date, locale: Locale) {
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
