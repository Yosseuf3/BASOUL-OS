import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/i18n";
import { redirect } from "next/navigation";

export const dynamic="force-dynamic";
export const revalidate=0;

type Movement={item_id:string;quantity:number|string|null;unit_cost:number|string|null;items:{sku?:string;name_en?:string;name_ar?:string;uom?:string}|{sku?:string;name_en?:string;name_ar?:string;uom?:string}[]|null};

export default async function InventoryValuationPage(){
 const locale=await getLocale();const ar=locale==="ar";const{supabase,user,membership}=await getCurrentMembership();if(!user)redirect("/login");
 if(!membership)redirect("/onboarding");const orgId=membership.organization_id;
 const[{data:org},{data:movements}]=await Promise.all([
  supabase.from("organizations").select("base_currency").eq("id",orgId).single(),
  supabase.from("inventory_movements").select("item_id,quantity,unit_cost,items(sku,name_en,name_ar,uom)").eq("organization_id",orgId)
 ]);
 const currency=org?.base_currency||"SAR";const money=(v:number)=>formatMoney(v,currency,locale);const grouped=new Map<string,{sku:string;name:string;uom:string;qty:number;value:number}>();
 for(const row of (movements||[]) as Movement[]){const item=Array.isArray(row.items)?row.items[0]:row.items;const prev=grouped.get(row.item_id)||{sku:item?.sku||"—",name:ar?(item?.name_ar||item?.name_en||"—"):(item?.name_en||item?.name_ar||"—"),uom:item?.uom||"",qty:0,value:0};const q=Number(row.quantity||0);const c=Number(row.unit_cost||0);prev.qty+=q;prev.value+=q*c;grouped.set(row.item_id,prev);}
 const rows=[...grouped.values()].filter(x=>Math.abs(x.qty)>0.000001).sort((a,b)=>a.sku.localeCompare(b.sku));const total=rows.reduce((s,r)=>s+r.value,0);
 return <AppShell><div className="topline"><div><h1 style={{margin:0}}>{ar?"تقييم المخزون":"Inventory valuation"}</h1><div className="muted">{ar?"قيمة المخزون محسوبة مباشرة من حركات الكمية × تكلفة الحركة":"Inventory value derived directly from movement quantity × movement unit cost"}</div></div><span className="badge">{money(total)}</span></div><section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>SKU</th><th>{ar?"الصنف":"Item"}</th><th>{ar?"الكمية الصافية":"Net quantity"}</th><th>{ar?"متوسط القيمة للوحدة":"Implied unit value"}</th><th>{ar?"القيمة":"Value"}</th></tr></thead><tbody>{rows.map(r=><tr key={r.sku}><td>{r.sku}</td><td>{r.name}</td><td>{r.qty.toFixed(3)} {r.uom}</td><td>{money(r.qty? r.value/r.qty:0)}</td><td><strong>{money(r.value)}</strong></td></tr>)}</tbody></table></section></AppShell>;
}
