export type AccountClass =
  | "fixed_assets" | "current_assets" | "cash" | "banks" | "receivables"
  | "liabilities" | "payables" | "capital" | "partner_current" | "reserves" | "other_equity"
  | "revenue" | "operating_expense" | "admin_expense" | "marketing_expense" | "other_expense";

export const ACCOUNT_CLASS_TYPE: Record<AccountClass,"asset"|"liability"|"equity"|"revenue"|"expense"> = {
  fixed_assets:"asset", current_assets:"asset", cash:"asset", banks:"asset", receivables:"asset",
  liabilities:"liability", payables:"liability",
  capital:"equity", partner_current:"equity", reserves:"equity", other_equity:"equity",
  revenue:"revenue",
  operating_expense:"expense", admin_expense:"expense", marketing_expense:"expense", other_expense:"expense",
};

export const ACCOUNT_CLASS_ORDER: AccountClass[] = [
  "fixed_assets","current_assets","cash","banks","receivables","liabilities","payables",
  "capital","partner_current","reserves","other_equity","revenue","operating_expense","admin_expense","marketing_expense","other_expense"
];

export function accountClassLabel(key:AccountClass,ar:boolean){const x:Record<AccountClass,[string,string]>={
  fixed_assets:["Fixed assets","الأصول الثابتة"],current_assets:["Other current assets","أصول متداولة أخرى"],cash:["Cash","النقدية"],banks:["Banks","البنوك"],receivables:["Customers / receivables","العملاء / الذمم المدينة"],
  liabilities:["Other liabilities","التزامات أخرى"],payables:["Suppliers / payables","الموردون / الذمم الدائنة"],capital:["Capital","رأس المال"],partner_current:["Partners current accounts","جاري الشركاء"],reserves:["Reserves","الاحتياطي"],other_equity:["Other equity","حقوق ملكية أخرى"],revenue:["Revenue","الإيرادات"],operating_expense:["Operating expenses","مصروفات تشغيلية"],admin_expense:["General & administrative expenses","مصروفات عمومية وإدارية"],marketing_expense:["Marketing & promotion expenses","مصروفات التسويق والترويج"],other_expense:["Other expenses","مصروفات أخرى"]};return ar?x[key][1]:x[key][0];}

export function inferAccountClass(a:{type:string;code?:string|null;name_en?:string|null;name_ar?:string|null}):AccountClass{
  const n=`${a.name_en||""} ${a.name_ar||""}`.toLowerCase(),code=a.code||"";
  if(a.type==="asset"){if(/fixed asset|equipment|vehicle|building|furniture|أصول.*ثابت|أصل.*ثابت|معدات|سيارات|مباني|أثاث|اثاث/.test(n))return"fixed_assets";if(code==="1100"||/accounts? receivable|trade receivable|ذمم.*مدينة|حسابات.*عملاء/.test(n))return"receivables";if(/bank account|حساب.*بنك|حساب.*مصرف/.test(n))return"banks";if(code==="1000"||/cash on hand|petty cash|cash account|الصندوق|عهدة نقدية/.test(n))return"cash";return"current_assets";}
  if(a.type==="liability")return code==="2100"||/accounts? payable|trade payable|ذمم.*دائنة|حسابات.*مورد/.test(n)?"payables":"liabilities";
  if(a.type==="equity"){if(/partner current|partner drawing|جاري.*شريك|جاري الشركاء/.test(n))return"partner_current";if(/reserve|احتياط/.test(n))return"reserves";if(/capital|رأس المال|راس المال/.test(n))return"capital";return"other_equity";}
  if(a.type==="revenue")return"revenue";
  if(a.type==="expense"){if(/marketing|advert|promotion|campaign|تسويق|دعاية|إعلان|اعلان|ترويج/.test(n))return"marketing_expense";if(/direct operating|cost of sales|cost of goods|operating expense|تكلفة.*مبيعات|تكلفة.*بضاعة|مصروفات.*تشغيل/.test(n))return"operating_expense";return"admin_expense";}
  return"other_expense";
}
