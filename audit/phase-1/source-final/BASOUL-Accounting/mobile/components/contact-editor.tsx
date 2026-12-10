import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { createContact, updateContact, type ContactSummary } from "@/lib/accounting-data";

const ink="#14213D", muted="#667085", blue="#155EEF", danger="#B42318";
const input={minHeight:46,borderWidth:1,borderColor:"#D0D5DD",borderRadius:12,paddingHorizontal:12,textAlign:"right" as const,color:ink,backgroundColor:"white"};

export function ContactEditor({ organizationId, kind, contact, onSaved, onCancel }: {
  organizationId:string; kind:"customer"|"supplier"; contact?:ContactSummary|null; onSaved:()=>void; onCancel?:()=>void;
}) {
  const [code,setCode]=useState(contact?.code||"");
  const [name,setName]=useState(contact?.display_name||"");
  const [tax,setTax]=useState(contact?.tax_number||"");
  const [email,setEmail]=useState(contact?.email||"");
  const [phone,setPhone]=useState(contact?.phone||"");
  const [city,setCity]=useState(contact?.city||"");
  const [region,setRegion]=useState(contact?.region||"");
  const [active,setActive]=useState(contact?.is_active??true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState<string|null>(null);
  useEffect(()=>{setCode(contact?.code||"");setName(contact?.display_name||"");setTax(contact?.tax_number||"");setEmail(contact?.email||"");setPhone(contact?.phone||"");setCity(contact?.city||"");setRegion(contact?.region||"");setActive(contact?.is_active??true);setMessage(null)},[contact?.id]);

  async function save(){
    if(!code.trim()||!name.trim()){setMessage("الرمز والاسم مطلوبان.");return}
    setBusy(true);setMessage(null);
    try{
      const payload={code,display_name:name,legal_name:name,tax_number:tax,email,phone,city,region,is_active:active};
      if(contact) await updateContact(organizationId,contact.id,payload); else await createContact(organizationId,kind,payload);
      onSaved();
      if(!contact){setCode("");setName("");setTax("");setEmail("");setPhone("");setCity("");setRegion("");setActive(true)}
    }catch(error:any){setMessage(error?.code==="23505"?"الرمز مستخدم بالفعل.":error?.message||"تعذر حفظ البيانات.")}
    finally{setBusy(false)}
  }

  return <View style={{gap:9,padding:14,borderRadius:16,backgroundColor:"#F4F7FB"}}>
    <Text selectable style={{color:ink,fontWeight:"900",textAlign:"right"}}>{contact?"تعديل البيانات":kind==="customer"?"إضافة عميل":"إضافة مورد"}</Text>
    <TextInput accessibilityLabel="الرمز" value={code} onChangeText={setCode} placeholder="الرمز" style={input}/>
    <TextInput accessibilityLabel="الاسم" value={name} onChangeText={setName} placeholder="الاسم" style={input}/>
    <TextInput accessibilityLabel="الرقم الضريبي" value={tax} onChangeText={setTax} placeholder="الرقم الضريبي" keyboardType="number-pad" style={input}/>
    <TextInput accessibilityLabel="البريد الإلكتروني" value={email} onChangeText={setEmail} placeholder="البريد الإلكتروني" keyboardType="email-address" autoCapitalize="none" style={input}/>
    <TextInput accessibilityLabel="الهاتف" value={phone} onChangeText={setPhone} placeholder="الهاتف" keyboardType="phone-pad" style={input}/>
    <TextInput accessibilityLabel="المدينة" value={city} onChangeText={setCity} placeholder="المدينة" style={input}/>
    <TextInput accessibilityLabel="المنطقة" value={region} onChangeText={setRegion} placeholder="المنطقة" style={input}/>
    {contact?<Pressable accessibilityRole="button" onPress={()=>setActive(v=>!v)} style={{minHeight:42,justifyContent:"center"}}><Text style={{color:blue,fontWeight:"800",textAlign:"right"}}>الحالة: {active?"نشط":"غير نشط"} — اضغط للتغيير</Text></Pressable>:null}
    {message?<Text selectable style={{color:danger,textAlign:"right"}}>{message}</Text>:null}
    <View style={{flexDirection:"row-reverse",gap:8}}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={()=>void save()} style={{minHeight:46,flex:1,alignItems:"center",justifyContent:"center",borderRadius:12,backgroundColor:blue,opacity:busy?.6:1}}>{busy?<ActivityIndicator color="white"/>:<Text style={{color:"white",fontWeight:"900"}}>حفظ</Text>}</Pressable>
      {onCancel?<Pressable accessibilityRole="button" disabled={busy} onPress={onCancel} style={{minHeight:46,flex:1,alignItems:"center",justifyContent:"center",borderRadius:12,borderWidth:1,borderColor:"#D0D5DD"}}><Text style={{color:muted,fontWeight:"800"}}>إلغاء</Text></Pressable>:null}
    </View>
  </View>;
}
