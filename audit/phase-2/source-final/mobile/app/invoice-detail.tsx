import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { loadInvoiceDetail, purchaseReversalEligibility, reversePurchaseInvoice, type InvoiceDetail } from "@/lib/accounting-data";

const navy="#07152B",blue="#155EEF",ink="#14213D",muted="#667085",surface="#F4F7FB",danger="#B42318";

export default function InvoiceDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ organizationId:string; invoiceId:string; kind:"sales"|"purchases"; canWrite?:string }>();
  const organizationId = String(params.organizationId || "");
  const invoiceId = String(params.invoiceId || "");
  const kind = params.kind === "purchases" ? "purchases" : "sales";
  const canWrite = params.canWrite === "1";
  const [invoice,setInvoice] = useState<InvoiceDetail|null>(null);
  const [busy,setBusy] = useState(true);
  const [reversing,setReversing] = useState(false);
  const [message,setMessage] = useState<string|null>(null);
  const [refreshNonce,setRefreshNonce] = useState(0);

  const refresh = useCallback(async () => {
    if (!organizationId || !invoiceId) return;
    try { setBusy(true); setMessage(null); setInvoice(await loadInvoiceDetail(organizationId,kind,invoiceId)); }
    catch (error:any) { setMessage(error?.message || "تعذر تحميل تفاصيل الفاتورة."); }
    finally { setBusy(false); }
  },[organizationId,invoiceId,kind]);

  useEffect(()=>{ void refresh(); },[refresh,refreshNonce]);
  const eligibility = useMemo(()=>invoice ? purchaseReversalEligibility(invoice) : {eligible:false,reason:null},[invoice]);

  function confirmReversal() {
    if (!invoice || !eligibility.eligible) return;
    Alert.alert(
      "تأكيد عكس الفاتورة",
      "لن تُحذف الفاتورة. سيتم إنشاء إشعار دائن وقيد عكسي محاسبي مع بقاء الفاتورة والقيد الأصلي محفوظين في السجل المحاسبي.",
      [
        {text:"إلغاء",style:"cancel"},
        {text:"تأكيد العكس",style:"destructive",onPress:async()=>{
          try { setReversing(true); setMessage(null); await reversePurchaseInvoice(invoice.id); await refresh(); setMessage("تم عكس الفاتورة بنجاح وحُدّثت الأرصدة."); }
          catch (error:any) { setMessage(error?.message || "تعذر عكس الفاتورة."); }
          finally { setReversing(false); }
        }},
      ],
    );
  }

  if (busy && !invoice) return <View style={{flex:1,alignItems:"center",justifyContent:"center",gap:10}}><ActivityIndicator/><Text>جاري تحميل تفاصيل الفاتورة…</Text></View>;
  if (!invoice) return <View style={{flex:1,padding:20,justifyContent:"center",gap:14}}><Text style={{color:danger,textAlign:"right"}}>{message || "تعذر فتح الفاتورة."}</Text><Pressable onPress={()=>void refresh()}><Text style={{color:blue,textAlign:"right"}}>إعادة المحاولة</Text></Pressable><Pressable onPress={()=>router.back()}><Text style={{color:muted,textAlign:"right"}}>رجوع</Text></Pressable></View>;

  return <ScrollView contentContainerStyle={{padding:14,paddingBottom:40,gap:12}}>
    <View style={{backgroundColor:navy,padding:18,borderRadius:22,gap:6}}><Text style={{color:"white",fontSize:22,fontWeight:"900",textAlign:"right"}}>{kind==="purchases"?"تفاصيل فاتورة المشتريات":"تفاصيل فاتورة المبيعات"}</Text><Text style={{color:"#CFD8E8",textAlign:"right"}}>{invoice.invoice_no}</Text></View>
    <View style={{backgroundColor:"white",padding:16,borderRadius:18,gap:10}}>
      <Row label="رقم الفاتورة" value={invoice.invoice_no}/><Row label={kind==="purchases"?"المورد":"العميل"} value={invoice.contact_name || "—"}/><Row label="التاريخ" value={invoice.invoice_date}/><Row label="تاريخ الاستحقاق" value={invoice.due_date || "—"}/><Row label="الحالة" value={statusLabel(invoice.status)}/>
    </View>
    <View style={{backgroundColor:surface,padding:16,borderRadius:18,gap:8}}><Money label="قبل الضريبة" value={invoice.subtotal} currency={invoice.currency}/><Money label="ضريبة القيمة المضافة" value={invoice.tax_total} currency={invoice.currency}/><Money label="الإجمالي" value={invoice.grand_total} currency={invoice.currency} strong/><Money label="المدفوع" value={invoice.paid_amount} currency={invoice.currency}/><Money label="المتبقي" value={invoice.outstanding_amount} currency={invoice.currency} strong/></View>
    {kind==="purchases" && canWrite && eligibility.eligible ? <Pressable accessibilityRole="button" accessibilityLabel="عكس الفاتورة" disabled={reversing} onPress={confirmReversal} style={{minHeight:52,alignItems:"center",justifyContent:"center",borderRadius:14,backgroundColor:danger,opacity:reversing?.6:1}}>{reversing?<ActivityIndicator color="white"/>:<Text style={{color:"white",fontWeight:"900"}}>عكس الفاتورة</Text>}</Pressable>:null}
    {kind==="purchases" && !eligibility.eligible && eligibility.reason ? <Text selectable style={{color:muted,textAlign:"right",lineHeight:22}}>{eligibility.reason}</Text>:null}
    {invoice.status==="draft" && canWrite ? <Pressable accessibilityRole="button" onPress={()=>router.replace({pathname:kind==="purchases"?"/purchase-invoice":"/sales-invoice",params:{organizationId,invoiceId}})} style={{minHeight:50,alignItems:"center",justifyContent:"center",borderRadius:13,backgroundColor:blue}}><Text style={{color:"white",fontWeight:"900"}}>تعديل المسودة</Text></Pressable>:null}
    {message?<Text selectable style={{color:message.includes("بنجاح")?blue:danger,textAlign:"right"}}>{message}</Text>:null}
    <Pressable onPress={()=>router.back()} style={{minHeight:46,alignItems:"center",justifyContent:"center"}}><Text style={{color:muted,fontWeight:"800"}}>رجوع إلى الفواتير</Text></Pressable>
  </ScrollView>;
}

function Row({label,value}:{label:string;value:string}) { return <View style={{flexDirection:"row-reverse",justifyContent:"space-between",gap:12}}><Text style={{color:muted}}>{label}</Text><Text selectable style={{color:ink,fontWeight:"800",flexShrink:1,textAlign:"left"}}>{value}</Text></View>; }
function Money({label,value,currency,strong=false}:{label:string;value:number;currency:string;strong?:boolean}) { return <View style={{flexDirection:"row-reverse",justifyContent:"space-between"}}><Text style={{color:ink,fontWeight:strong?"900":"600"}}>{label}</Text><Text style={{color:ink,fontWeight:strong?"900":"600"}}>{value.toFixed(2)} {currency}</Text></View>; }
function statusLabel(status:string) { return ({draft:"مسودة",posted:"مرحّلة",partially_paid:"مسددة جزئيًا",paid:"مسددة",reversed:"معكوسة"} as Record<string,string>)[status] || status; }
