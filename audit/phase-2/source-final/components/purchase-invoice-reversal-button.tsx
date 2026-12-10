"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function PurchaseInvoiceReversalButton({ invoiceId, locale }: { invoiceId:string; locale:"ar"|"en" }) {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const router=useRouter();
  const ar=locale==="ar";
  async function reverse(){
    if(!window.confirm(ar?"سيُنشأ قيد عكسي مستقل وستبقى الفاتورة الأصلية محفوظة للتدقيق. هل تريد المتابعة؟":"This creates a separate reversal journal and preserves the original invoice. Continue?"))return;
    setBusy(true);setMessage("");
    const supabase=createClient();
    const{error}=await supabase.rpc("reverse_purchase_invoice_authenticated",{p_invoice_id:invoiceId,p_reversal_date:new Date().toISOString().slice(0,10),p_reason:"Web purchase invoice reversal"});
    if(error)setMessage(error.message);else{setMessage(ar?"تم عكس الفاتورة.":"Invoice reversed.");router.refresh();}
    setBusy(false);
  }
  return <div><button className="tableAction" type="button" disabled={busy} onClick={()=>void reverse()}>{busy?(ar?"جارٍ العكس…":"Reversing…"):(ar?"عكس الفاتورة":"Reverse invoice")}</button>{message&&<div className="muted" style={{fontSize:11}}>{message}</div>}</div>;
}
