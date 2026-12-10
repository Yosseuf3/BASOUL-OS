"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/i18n";
import { interpolate, op } from "@/lib/operational-i18n";

type Invoice={invoice_id:string;invoice_no:string;supplier_id:string;supplier_name:string;outstanding_amount:number};
type Account={id:string;code:string;name_en:string;name_ar:string|null};

export function SupplierPaymentForm({organizationId,branchId,appUserId,currency,invoices,cashAccounts,locale}:{organizationId:string;branchId:string|null;appUserId:string|null;currency:string;invoices:Invoice[];cashAccounts:Account[];locale:Locale}){
 const t=op(locale); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [invoiceId,setInvoiceId]=useState(invoices[0]?.invoice_id||""); const selectedInvoice=useMemo(()=>invoices.find(i=>i.invoice_id===invoiceId),[invoiceId,invoices]); const [amount,setAmount]=useState(selectedInvoice?.outstanding_amount||0); const router=useRouter();
 function changeInvoice(id:string){setInvoiceId(id);const invoice=invoices.find(i=>i.invoice_id===id);setAmount(invoice?.outstanding_amount||0);}
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage("");const form=new FormData(event.currentTarget);const supabase=createClient();const paymentNo=String(form.get("paymentNo")||"").trim();const paymentDate=String(form.get("paymentDate")||"");const bankAccountId=String(form.get("bankAccountId")||"");const reference=String(form.get("reference")||"").trim()||null;const invoice=invoices.find(i=>i.invoice_id===invoiceId);
 if(!invoice||amount<=0||amount>invoice.outstanding_amount){setMessage(t.payment.invalid);setBusy(false);return;}
 const {error:postError}=await supabase.rpc("create_supplier_payment_authenticated",{p_organization_id:organizationId,p_branch_id:branchId,p_invoice_id:invoice.invoice_id,p_payment_no:paymentNo,p_payment_date:paymentDate,p_bank_account_id:bankAccountId,p_amount:amount,p_reference:reference}); if(postError)setMessage(interpolate(t.payment.failedPost,{error:postError.message})); else {setMessage(interpolate(t.payment.success,{no:paymentNo}));event.currentTarget.reset();setInvoiceId(invoices[0]?.invoice_id||"");setAmount(invoices[0]?.outstanding_amount||0);} setBusy(false);router.refresh();}
 return <form className="panel stack" onSubmit={submit}><div><h2 style={{marginTop:0}}>{t.payment.new}</h2><div className="muted">{t.payment.hint}</div></div><div className="formGrid">
 <label className="field"><span>{t.payment.paymentNo}</span><input name="paymentNo" placeholder="PAY-001" required/></label><label className="field"><span>{t.common.date}</span><input name="paymentDate" type="date" required/></label><label className="field"><span>{t.common.invoice}</span><select value={invoiceId} onChange={e=>changeInvoice(e.target.value)} required>{invoices.map(i=><option key={i.invoice_id} value={i.invoice_id}>{i.invoice_no} — {i.supplier_name} — {formatMoney(i.outstanding_amount,currency,locale)}</option>)}</select></label><label className="field"><span>{t.common.bankCash}</span><select name="bankAccountId" required>{cashAccounts.map(a=><option key={a.id} value={a.id}>{a.code} — {locale==="ar"?(a.name_ar||a.name_en):a.name_en}</option>)}</select></label><label className="field"><span>{t.common.amount}</span><input type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={e=>setAmount(Number(e.target.value))} required/></label><label className="field"><span>{t.common.reference}</span><input name="reference" placeholder={locale==="ar"?"تحويل بنكي / نقدي":"Bank transfer / cash"}/></label></div>
 {selectedInvoice&&<div className="invoiceTotals"><span>{t.common.invoice}<strong>{selectedInvoice.invoice_no}</strong></span><span>{t.common.outstanding}<strong>{formatMoney(selectedInvoice.outstanding_amount,currency,locale)}</strong></span><span>{t.payment.after}<strong>{formatMoney(Math.max(selectedInvoice.outstanding_amount-amount,0),currency,locale)}</strong></span></div>}{message&&<div className="message">{message}</div>}<button className="button" disabled={busy||!invoices.length||!cashAccounts.length}>{busy?t.common.posting:t.payment.createPost}</button></form>;
}
