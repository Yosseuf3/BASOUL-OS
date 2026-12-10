"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";

export function SalesDocumentAction({kind,id,organizationId,branchId,currency,locale}:{kind:"quote"|"order";id:string;organizationId:string;branchId:string|null;currency:string;locale:Locale}){
 const ar=locale==="ar",router=useRouter();const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function convert(){setBusy(true);setMessage("");const s=createClient();
 if(kind==="quote"){
  const {data:q,error}=await s.from("sales_quotes").select("*,sales_quote_lines(*)").eq("id",id).single();if(error||!q){setMessage(error?.message||"Failed");setBusy(false);return;}
  const orderNo=`SO-${q.quote_no}`;const {data:o,error:oe}=await s.from("sales_orders").insert({organization_id:organizationId,branch_id:branchId,order_no:orderNo,customer_id:q.customer_id,order_date:new Date().toISOString().slice(0,10),expected_date:q.valid_until,currency,status:"confirmed",subtotal:q.subtotal,tax_total:q.tax_total,grand_total:q.grand_total,source_quote_id:q.id}).select("id").single();if(oe||!o){setMessage(oe?.message||"Failed");setBusy(false);return;}
  const lines=(q.sales_quote_lines||[]).map((l:any)=>({order_id:o.id,line_no:l.line_no,item_id:l.item_id||null,description:l.description,revenue_account_id:l.revenue_account_id,quantity:l.quantity,unit_price:l.unit_price,discount_amount:l.discount_amount,tax_code_id:l.tax_code_id,line_net:l.line_net,tax_amount:l.tax_amount,line_total:l.line_total}));const {error:le}=await s.from("sales_order_lines").insert(lines);if(le){setMessage(le.message);setBusy(false);return;}await s.from("sales_quotes").update({status:"converted",converted_order_id:o.id}).eq("id",id);setMessage(ar?"تم التحويل إلى أمر بيع.":"Converted to sales order.");
 }else{
  const {data:o,error}=await s.from("sales_orders").select("*,sales_order_lines(*)").eq("id",id).single();if(error||!o){setMessage(error?.message||"Failed");setBusy(false);return;}
  const invoiceNo=`INV-${o.order_no}`;const {data:i,error:ie}=await s.from("sales_invoices").insert({organization_id:organizationId,branch_id:branchId,invoice_no:invoiceNo,customer_id:o.customer_id,invoice_date:new Date().toISOString().slice(0,10),due_date:o.expected_date,currency,exchange_rate:1,status:"draft",subtotal:o.subtotal,tax_total:o.tax_total,grand_total:o.grand_total}).select("id").single();if(ie||!i){setMessage(ie?.message||"Failed");setBusy(false);return;}
  const lines=(o.sales_order_lines||[]).map((l:any)=>({invoice_id:i.id,line_no:l.line_no,item_id:l.item_id||null,description:l.description,revenue_account_id:l.revenue_account_id,quantity:l.quantity,unit_price:l.unit_price,discount_amount:l.discount_amount,tax_code_id:l.tax_code_id,line_net:l.line_net,tax_amount:l.tax_amount,line_total:l.line_total}));const {error:le}=await s.from("sales_invoice_lines").insert(lines);if(le){setMessage(le.message);setBusy(false);return;}await s.from("sales_orders").update({status:"converted",converted_invoice_id:i.id}).eq("id",id);setMessage(ar?"تم إنشاء فاتورة مسودة.":"Draft invoice created.");
 }
 setBusy(false);router.refresh();}
 return <div className="inlineDocAction"><button type="button" className="tableAction" disabled={busy} onClick={convert}>{busy?"…":kind==="quote"?(ar?"تحويل لأمر بيع":"To order"):(ar?"تحويل لفاتورة":"To invoice")}</button>{message&&<small className="muted">{message}</small>}</div>;
}
