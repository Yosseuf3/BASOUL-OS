import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import type { Session } from "@supabase/supabase-js";
import { listActiveMemberships, membershipLabel, type CanonicalMembership } from "@/lib/membership";
import { listContacts, listInvoices, listReceipts, loadDashboardSummary, type ContactSummary, type InvoiceSummary, type MobileDashboardSummary, type PaymentSummary } from "@/lib/accounting-data";
import { clearSelectedOrganization, persistSelectedOrganization, restoreValidatedOrganization } from "@/lib/organization-context";
import { supabase } from "@/lib/supabase";
import { can, contactWriteCapability } from "@/lib/accounting-capabilities";
import { ContactEditor } from "@/components/contact-editor";

const navy = "#07152B";
const blue = "#155EEF";
const cyan = "#25C2F5";
const ink = "#14213D";
const muted = "#667085";
const surface = "#F4F7FB";
const danger = "#B42318";

type Section = "dashboard" | "customers" | "suppliers" | "sales" | "purchases" | "receipts";

export default function HomeScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const compact = width <= 380 || height <= 720;
  const pagePadding = compact ? 12 : 20;
  const pageGap = compact ? 10 : 16;
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [memberships, setMemberships] = useState<CanonicalMembership[]>([]);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null);
  const [summary, setSummary] = useState<MobileDashboardSummary | null>(null);
  const [contacts, setContacts] = useState<ContactSummary[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [receipts, setReceipts] = useState<PaymentSummary[]>([]);
  const [section, setSection] = useState<Section>("dashboard");
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const selectedMembership = useMemo(
    () => memberships.find((membership) => membership.organizationId === selectedOrganizationId) ?? null,
    [memberships, selectedOrganizationId],
  );

  useFocusEffect(useCallback(() => {
    setRefreshNonce((value) => value + 1);
  }, []));

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!session?.user.id) {
      setMemberships([]);
      setSelectedOrganizationId(null);
      setSummary(null);
      setContacts([]);
      setInvoices([]);
      setReceipts([]);
      return;
    }

    setMembershipLoading(true);
    setMessage(null);
    listActiveMemberships(session.user.id)
      .then(async (rows) => {
        if (cancelled) return;
        setMemberships(rows);
        const restored = await restoreValidatedOrganization(session.user.id, rows);
        if (cancelled) return;
        if (restored) {
          setSelectedOrganizationId(restored);
        } else if (rows.length === 1) {
          await persistSelectedOrganization(session.user.id, rows[0].organizationId);
          if (!cancelled) setSelectedOrganizationId(rows[0].organizationId);
        } else {
          setSelectedOrganizationId(null);
        }
      })
      .catch(() => !cancelled && setMessage("تعذر تحميل المنشآت. حاول مرة أخرى."))
      .finally(() => !cancelled && setMembershipLoading(false));

    return () => {
      cancelled = true;
    };
  }, [session?.user.id]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedOrganizationId) {
      setSummary(null);
      return;
    }
    setSummary(null);
    setDataLoading(true);
    setMessage(null);
    loadDashboardSummary(selectedOrganizationId)
      .then((value) => !cancelled && setSummary(value))
      .catch(() => !cancelled && setMessage("تعذر تحميل لوحة المعلومات. حاول مرة أخرى."))
      .finally(() => !cancelled && setDataLoading(false));
    return () => { cancelled = true; };
  }, [selectedOrganizationId, refreshNonce]);

  useEffect(() => {
    let cancelled = false;
    setContacts([]);
    if (!selectedOrganizationId || !["customers", "suppliers"].includes(section)) return;
    setDataLoading(true);
    setMessage(null);
    listContacts(selectedOrganizationId, section === "customers" ? "customer" : "supplier")
      .then((rows) => !cancelled && setContacts(rows))
      .catch(() => !cancelled && setMessage("تعذر تحميل جهات الاتصال. حاول مرة أخرى."))
      .finally(() => !cancelled && setDataLoading(false));
    return () => { cancelled = true; };
  }, [section, selectedOrganizationId, refreshNonce]);

  useEffect(() => {
    let cancelled = false;
    setInvoices([]);
    if (!selectedOrganizationId || !["sales", "purchases"].includes(section)) return;
    setDataLoading(true);
    setMessage(null);
    listInvoices(selectedOrganizationId, section === "sales" ? "sales" : "purchases")
      .then((rows) => !cancelled && setInvoices(rows))
      .catch(() => !cancelled && setMessage("تعذر تحميل الفواتير. حاول مرة أخرى."))
      .finally(() => !cancelled && setDataLoading(false));
    return () => { cancelled = true; };
  }, [section, selectedOrganizationId, refreshNonce]);

  useEffect(() => {
    let cancelled = false;
    setReceipts([]);
    if (!selectedOrganizationId || section !== "receipts") return;
    setDataLoading(true);
    setMessage(null);
    listReceipts(selectedOrganizationId)
      .then((rows) => !cancelled && setReceipts(rows))
      .catch(() => !cancelled && setMessage("تعذر تحميل التحصيلات. حاول مرة أخرى."))
      .finally(() => !cancelled && setDataLoading(false));
    return () => { cancelled = true; };
  }, [section, selectedOrganizationId, refreshNonce]);

  useEffect(() => {
    if (!message || !session || !selectedOrganizationId || dataLoading) return;
    const retryTimer = setTimeout(() => setRefreshNonce((value) => value + 1), 4000);
    return () => clearTimeout(retryTimer);
  }, [message, session, selectedOrganizationId, dataLoading]);

  async function selectOrganization(organizationId: string) {
    if (!session?.user.id || !memberships.some((membership) => membership.organizationId === organizationId)) return;
    await persistSelectedOrganization(session.user.id, organizationId);
    setSelectedOrganizationId(organizationId);
    setSection("dashboard");
  }

  async function chooseAnotherOrganization() {
    if (session?.user.id) await clearSelectedOrganization(session.user.id);
    setSelectedOrganizationId(null);
    setSection("dashboard");
    setSummary(null);
    setContacts([]);
    setInvoices([]);
    setReceipts([]);
  }

  async function signIn() {
    setAuthBusy(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setMessage(formatAuthError(error.message));
    setAuthBusy(false);
  }

  async function signOut() {
    setAuthBusy(true);
    await supabase.auth.signOut();
    setSection("dashboard");
    setAuthBusy(false);
  }

  if (loading) return <CenteredSplash />;

  if (!session) {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: compact ? 16 : 24, paddingBottom: 32, gap: compact ? 12 : 18 }}>
        <View style={{ gap: 8 }}>
          <Text selectable style={{ color: cyan, fontSize: 14, fontWeight: "800", textAlign: "right" }}>BASOUL · MOBILE</Text>
          <Text selectable style={{ color: navy, fontSize: compact ? 26 : 30, fontWeight: "900", textAlign: "right" }}>بسول المحاسبي</Text>
          <Text selectable style={{ color: muted, fontSize: compact ? 15 : 16, lineHeight: 24, textAlign: "right" }}>تسجيل الدخول إلى نفس الحساب والمنشآت المعتمدة في النظام الحالي.</Text>
        </View>
        <View style={{ gap: 12, backgroundColor: "white", padding: compact ? 14 : 18, borderRadius: 22 }}>
          <TextInput accessibilityLabel="البريد الإلكتروني" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" placeholder="البريد الإلكتروني" style={inputStyle} />
          <TextInput accessibilityLabel="كلمة المرور" value={password} onChangeText={setPassword} secureTextEntry textContentType="password" placeholder="كلمة المرور" style={inputStyle} />
          {message ? <Text selectable style={{ color: danger, textAlign: "right" }}>{message}</Text> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="تسجيل الدخول" disabled={authBusy || !email || !password} onPress={signIn} style={{ minHeight: 52, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: blue, opacity: authBusy || !email || !password ? 0.55 : 1 }}>
            {authBusy ? <ActivityIndicator color="white" /> : <Text selectable style={{ color: "white", fontWeight: "900", fontSize: 16 }}>تسجيل الدخول</Text>}
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  if (!selectedOrganizationId) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: pagePadding, paddingBottom: 32, gap: pageGap }}>
        <Header email={session.user.email ?? ""} compact={compact} />
        <Card compact={compact}>
          <Text selectable style={{ color: ink, fontSize: compact ? 18 : 20, fontWeight: "900", textAlign: "right" }}>اختر المنشأة</Text>
          {membershipLoading ? <ActivityIndicator /> : memberships.map((membership) => (
            <Pressable accessibilityRole="button" key={membership.organizationId} onPress={() => void selectOrganization(membership.organizationId)} style={{ padding: compact ? 12 : 16, borderRadius: 16, backgroundColor: surface, gap: 6 }}>
              <Text selectable style={{ color: ink, fontWeight: "900", textAlign: "right" }}>{membershipLabel(membership)}</Text>
              <Text selectable style={{ color: muted, textAlign: "right" }}>الأدوار: {membership.roleCodes.join("، ") || "قراءة"}</Text>
            </Pressable>
          ))}
          {!membershipLoading && !memberships.length ? <Text selectable style={{ color: muted, textAlign: "right" }}>لا توجد عضوية نشطة لهذا الحساب.</Text> : null}
          {message ? <Text selectable style={{ color: danger, textAlign: "right" }}>{message}</Text> : null}
        </Card>
        <SignOutButton busy={authBusy} onPress={signOut} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: pagePadding, paddingBottom: 32, gap: pageGap }}>
      <Header email={session.user.email ?? ""} compact={compact} />
      <Card compact={compact}>
        <Text selectable style={{ color: muted, textAlign: "right", fontSize: 12 }}>المنشأة الحالية</Text>
        <Text selectable style={{ color: ink, textAlign: "right", fontWeight: "900", flexShrink: 1 }}>{selectedMembership ? membershipLabel(selectedMembership) : "المنشأة"}</Text>
        <Text selectable style={{ color: muted, textAlign: "right", fontSize: 12 }}>الأدوار: {selectedMembership?.roleCodes.join("، ") || "قراءة"}</Text>
        {memberships.length > 1 ? <Pressable accessibilityRole="button" onPress={() => void chooseAnotherOrganization()} style={{ alignSelf: "flex-end", paddingVertical: 8 }}><Text selectable style={{ color: blue, fontWeight: "800" }}>تغيير المنشأة</Text></Pressable> : null}
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: "row-reverse", gap: 8, paddingHorizontal: 1 }}>
        <NavButton active={section === "dashboard"} label="الرئيسية" onPress={() => setSection("dashboard")} compact={compact} />
        <NavButton active={section === "customers"} label="العملاء" onPress={() => setSection("customers")} compact={compact} />
        <NavButton active={section === "suppliers"} label="الموردون" onPress={() => setSection("suppliers")} compact={compact} />
        <NavButton active={section === "sales"} label="المبيعات" onPress={() => setSection("sales")} compact={compact} />
        <NavButton active={section === "purchases"} label="المشتريات" onPress={() => setSection("purchases")} compact={compact} />
        <NavButton active={section === "receipts"} label="التحصيلات" onPress={() => setSection("receipts")} compact={compact} />
        <NavButton active={false} label="التقارير" onPress={() => router.push({ pathname: "/reports", params: { organizationId: selectedOrganizationId } })} compact={compact} />
      </ScrollView>

      {dataLoading ? <ActivityIndicator /> : null}
      {message ? <View style={{ gap: 8 }}><Text selectable style={{ color: danger, textAlign: "right" }}>{message}</Text><Pressable accessibilityRole="button" onPress={() => setRefreshNonce((value) => value + 1)} style={{ minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: "#D0D5DD" }}><Text selectable style={{ color: ink, fontWeight: "800" }}>إعادة المحاولة</Text></Pressable></View> : null}
      {section === "dashboard" ? <Dashboard summary={summary} compact={compact} /> : null}
      {section === "customers" || section === "suppliers" ? <ContactsList contacts={contacts} kind={section} compact={compact} organizationId={selectedOrganizationId} roleCodes={selectedMembership?.roleCodes ?? []} onSaved={() => setRefreshNonce((value) => value + 1)} /> : null}
      {section === "sales" || section === "purchases" ? <InvoicesList invoices={invoices} kind={section} compact={compact} canWrite={section === "sales" ? can(selectedMembership?.roleCodes ?? [], "sales.write") : can(selectedMembership?.roleCodes ?? [], "purchases.write")} onCreate={() => router.push({ pathname: section === "sales" ? "/sales-invoice" : "/purchase-invoice", params: { organizationId: selectedOrganizationId } })} onOpen={(invoiceId) => router.push({ pathname: "/invoice-detail", params: { organizationId: selectedOrganizationId, invoiceId, kind: section, canWrite: section === "sales" ? (can(selectedMembership?.roleCodes ?? [], "sales.write") ? "1" : "0") : (can(selectedMembership?.roleCodes ?? [], "purchases.write") ? "1" : "0") } })} /> : null}
      {section === "receipts" ? <ReceiptsList receipts={receipts} compact={compact} canWrite={can(selectedMembership?.roleCodes ?? [], "payments.write")} onCreate={() => router.push({ pathname: "/settlement", params: { organizationId: selectedOrganizationId, kind: "receipt" } })} onSupplierPayment={() => router.push({ pathname: "/settlement", params: { organizationId: selectedOrganizationId, kind: "payment" } })} /> : null}

      <View style={{ padding: compact ? 12 : 14, borderRadius: 16, backgroundColor: "#EFF8FF" }}>
        <Text selectable style={{ color: "#175CD3", textAlign: "right", lineHeight: 21 }}>BASOUL Mobile 0.2: الكتابة متاحة تدريجيًا حسب صلاحيات دورك. العملاء والموردون يدعمان الآن الإنشاء والتعديل، وتبقى العمليات المالية خلف مسارات الترحيل المعتمدة.</Text>
      </View>
      <SignOutButton busy={authBusy} onPress={signOut} />
    </ScrollView>
  );
}

const inputStyle = { minHeight: 52, borderWidth: 1, borderColor: "#D0D5DD", borderRadius: 14, paddingHorizontal: 14, textAlign: "right" as const, color: ink };

function CenteredSplash() {
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: navy }}><ActivityIndicator /><Text selectable style={{ color: "white", paddingTop: 12 }}>BASOUL Accounting</Text></View>;
}

function Header({ email, compact }: { email: string; compact: boolean }) {
  return <View style={{ backgroundColor: navy, padding: compact ? 14 : 20, borderRadius: 24, gap: 8 }}><Text selectable style={{ color: cyan, fontWeight: "800", textAlign: "right" }}>BASOUL ACCOUNTING · MOBILE</Text><Text selectable style={{ color: "white", fontSize: compact ? 22 : 26, fontWeight: "900", textAlign: "right" }}>بسول المحاسبي</Text><Text selectable style={{ color: "#CFD8E8", textAlign: "right", flexShrink: 1 }}>{email}</Text></View>;
}

function Card({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  return <View style={{ backgroundColor: "white", padding: compact ? 14 : 18, borderRadius: 20, gap: compact ? 9 : 12 }}>{children}</View>;
}

function NavButton({ active, label, onPress, compact }: { active: boolean; label: string; onPress: () => void; compact: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={{ minWidth: compact ? 78 : 92, minHeight: 44, paddingHorizontal: compact ? 10 : 14, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: active ? blue : "white" }}><Text selectable style={{ color: active ? "white" : ink, fontWeight: "900" }}>{label}</Text></Pressable>;
}

function Dashboard({ summary, compact }: { summary: MobileDashboardSummary | null; compact: boolean }) {
  const cards = [["العملاء", summary?.customers ?? 0], ["الموردون", summary?.suppliers ?? 0], ["فواتير المبيعات", summary?.salesInvoices ?? 0], ["فواتير المشتريات", summary?.purchaseInvoices ?? 0]] as const;
  return <View style={{ gap: 10 }}><Text selectable style={{ color: ink, fontSize: compact ? 18 : 20, fontWeight: "900", textAlign: "right" }}>لوحة المعلومات</Text>{cards.map(([label, value]) => <Card key={label} compact={compact}><Text selectable style={{ color: muted, textAlign: "right" }}>{label}</Text><Text selectable style={{ color: navy, fontSize: compact ? 24 : 28, fontWeight: "900", textAlign: "right" }}>{value}</Text></Card>)}</View>;
}

function ContactsList({ contacts, kind, compact, organizationId, roleCodes, onSaved }: { contacts: ContactSummary[]; kind: "customers" | "suppliers"; compact: boolean; organizationId:string; roleCodes:string[]; onSaved:()=>void }) {
  const contactKind=kind==="customers"?"customer":"supplier";
  const canWrite=can(roleCodes,contactWriteCapability(contactKind));
  const [editingId,setEditingId]=useState<string|null>(null);
  const editing=contacts.find((contact)=>contact.id===editingId)??null;
  return <View style={{ gap: 10 }}>
    <Text selectable style={{ color: ink, fontSize: compact ? 18 : 20, fontWeight: "900", textAlign: "right" }}>{kind === "customers" ? "العملاء" : "الموردون"}</Text>
    {canWrite&&!editing?<ContactEditor organizationId={organizationId} kind={contactKind} onSaved={onSaved}/>:null}
    {!canWrite?<Text selectable style={{color:muted,textAlign:"right"}}>صلاحية قراءة فقط لهذا الدور.</Text>:null}
    {editing&&canWrite?<ContactEditor organizationId={organizationId} kind={contactKind} contact={editing} onSaved={()=>{setEditingId(null);onSaved()}} onCancel={()=>setEditingId(null)}/>:null}
    {contacts.length ? contacts.map((contact) => <Card key={contact.id} compact={compact}>
      <Text selectable style={{ color: ink, fontWeight: "900", textAlign: "right", flexShrink: 1 }}>{contact.display_name}</Text>
      <Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>{contact.code} · {contact.is_active ? "نشط" : "غير نشط"}</Text>
      {contact.tax_number ? <Text selectable style={{ color: muted, textAlign: "right" }}>الرقم الضريبي: {contact.tax_number}</Text> : null}
      {contact.email || contact.phone ? <Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>{contact.email || contact.phone}</Text> : null}
      {canWrite?<Pressable accessibilityRole="button" onPress={()=>setEditingId(contact.id)} style={{alignSelf:"flex-end",paddingVertical:8}}><Text style={{color:blue,fontWeight:"800"}}>تعديل</Text></Pressable>:null}
    </Card>) : <Empty />}
  </View>;
}

function InvoicesList({ invoices, kind, compact, canWrite, onCreate, onOpen }: { invoices: InvoiceSummary[]; kind: "sales" | "purchases"; compact: boolean; canWrite:boolean; onCreate:()=>void; onOpen:(invoiceId:string)=>void }) {
  return <View style={{ gap: 10 }}>
    <Text selectable style={{ color: ink, fontSize: compact ? 18 : 20, fontWeight: "900", textAlign: "right" }}>{kind === "sales" ? "فواتير المبيعات" : "فواتير المشتريات"}</Text>
    {canWrite?<Pressable accessibilityRole="button" onPress={onCreate} style={{minHeight:48,alignItems:"center",justifyContent:"center",borderRadius:13,backgroundColor:blue}}><Text style={{color:"white",fontWeight:"900"}}>{kind==="sales"?"+ فاتورة مبيعات جديدة":"+ فاتورة مشتريات جديدة"}</Text></Pressable>:null}
    {invoices.length ? invoices.map((invoice) => <Pressable accessibilityRole="button" accessibilityLabel={`فتح الفاتورة ${invoice.invoice_no}`} onPress={()=>onOpen(invoice.id)} key={invoice.id} style={{ backgroundColor: "white", padding: compact ? 14 : 18, borderRadius: 20, gap: compact ? 9 : 12 }}>
      <Text selectable style={{ color: ink, fontWeight: "900", textAlign: "right", flexShrink: 1 }}>{invoice.invoice_no}</Text>
      <Text selectable style={{ color: navy, fontWeight: "900", textAlign: "right", flexShrink: 1 }}>{formatMoney(invoice.grand_total, invoice.currency)}</Text>
      <Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>{invoice.contact_name || "—"}</Text>
      <Text selectable style={{ color: muted, textAlign: "right" }}>التاريخ: {invoice.invoice_date}</Text>
      <Text selectable style={{ color: muted, textAlign: "right" }}>تاريخ الاستحقاق: {invoice.due_date || "—"}</Text>
      <Text selectable style={{ color: muted, textAlign: "right" }}>الحالة: {invoice.status}</Text>
      <Text style={{color:blue,fontWeight:"800",textAlign:"right"}}>فتح التفاصيل</Text>
    </Pressable>) : <Empty />}
  </View>;
}

function ReceiptsList({ receipts, compact, canWrite, onCreate, onSupplierPayment }: { receipts: PaymentSummary[]; compact: boolean; canWrite:boolean; onCreate:()=>void; onSupplierPayment:()=>void }) {
  return <View style={{ gap: 10 }}><Text selectable style={{ color: ink, fontSize: compact ? 18 : 20, fontWeight: "900", textAlign: "right" }}>التحصيلات والمدفوعات</Text>
  {canWrite?<View style={{flexDirection:"row-reverse",gap:8}}><Pressable onPress={onCreate} style={{minHeight:46,flex:1,alignItems:"center",justifyContent:"center",borderRadius:12,backgroundColor:blue}}><Text style={{color:"white",fontWeight:"900"}}>+ سند قبض</Text></Pressable><Pressable onPress={onSupplierPayment} style={{minHeight:46,flex:1,alignItems:"center",justifyContent:"center",borderRadius:12,backgroundColor:navy}}><Text style={{color:"white",fontWeight:"900"}}>+ دفعة مورد</Text></Pressable></View>:null}
  {receipts.length ? receipts.map((receipt) => <Card key={receipt.id} compact={compact}><Text selectable style={{ color: ink, fontWeight: "900", textAlign: "right", flexShrink: 1 }}>{receipt.payment_no}</Text><Text selectable style={{ color: navy, fontWeight: "900", textAlign: "right", flexShrink: 1 }}>{formatMoney(receipt.amount, receipt.currency)}</Text><Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>{receipt.contact_name || "—"}</Text><Text selectable style={{ color: muted, textAlign: "right" }}>{receipt.payment_date} · {receipt.status}</Text><Text selectable style={{ color: muted, textAlign: "right", flexShrink: 1 }}>{receipt.posted ? "مرحّل محاسبيًا" : "غير مرحّل"}{receipt.reference ? ` · ${receipt.reference}` : ""}</Text></Card>) : <Empty />}</View>;
}

function Empty() {
  return <Text selectable style={{ color: muted, textAlign: "right" }}>لا توجد بيانات متاحة.</Text>;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("ar-SA", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function formatAuthError(message: string) {
  if (/invalid login credentials/i.test(message)) return "بيانات تسجيل الدخول غير صحيحة.";
  if (/fetch failed|network request failed|unable to resolve host|aborted|aborterror/i.test(message)) return "تعذر الاتصال بالخدمة. تحقق من الشبكة وحاول مرة أخرى.";
  return "تعذر تسجيل الدخول. حاول مرة أخرى.";
}

function SignOutButton({ busy, onPress }: { busy: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" disabled={busy} onPress={onPress} style={{ minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 1, borderColor: "#D0D5DD" }}><Text selectable style={{ color: ink, fontWeight: "800" }}>تسجيل الخروج</Text></Pressable>;
}
