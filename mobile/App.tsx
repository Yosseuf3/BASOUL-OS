import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, I18nManager, Image, Linking, Platform, SafeAreaView, StatusBar as NativeStatusBar, StyleSheet, TouchableOpacity, View } from "react-native";
import { LocaleProvider, Text } from "./src/i18n/LocalizedText";

// Arabic-first mobile UI: forceRTL stays on (native default), and the
// root container carries direction: layoutDirection(locale) so English
// renders full LTR (rows and text start from the left) while Arabic stays
// RTL, switchable without a restart. Text styles use textAlign "auto"
// with no forced writingDirection, so each string aligns by its own
// language; explicit textAlign "right" is still banned (React Native
// swaps left/right under RTL, landing it on the left edge). Identifier
// strings (email, ids) keep writingDirection "ltr".
I18nManager?.allowRTL?.(true);
I18nManager?.forceRTL?.(true);
import type { Session } from "@supabase/supabase-js";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import appConfig from "./app.json";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";
import { LoginScreen } from "./src/features/auth/LoginScreen";
import { completeMobileAuthUrl, getInitialAuthUrl } from "./src/features/auth/mobileAuth";
import { BOOT_FAILED_MESSAGE, SESSION_EXPIRED_MESSAGE, isSessionExpiredError, withBootTimeout } from "./src/features/auth/bootSession";
import { authenticateBiometric, isBiometricAvailable, loadBiometricLockEnabled, saveBiometricLockEnabled, shouldRelock } from "./src/features/auth/biometricLock";
import { DashboardScreen } from "./src/features/dashboard/DashboardScreen";
import { NotificationsScreen } from "./src/features/notifications/NotificationsScreen";
import { ProjectsScreen } from "./src/features/projects/ProjectsScreen";
import { TasksScreen } from "./src/features/tasks/TasksScreen";
import { CommandCenterScreen } from "./src/features/command-center/CommandCenterScreen";
import { CreateTaskScreen, type NewTaskInput } from "./src/features/create/CreateTaskScreen";
import { TimelineScreen } from "./src/features/timeline/TimelineScreen";
import { GlobalSearchScreen } from "./src/features/search/GlobalSearchScreen";
import { ArchitectureReviewScreen } from "./src/features/architecture/architecture-review-screen";
import { AdministrationScreen } from "./src/features/administration/AdministrationScreen";
import { GovernmentTransactionsScreen } from "./src/features/government-transactions/GovernmentTransactionsScreen";
import { addNotificationTapListener } from "./src/services/pushNotifications";
import { AccountScreen } from "./src/features/account/AccountScreen";
import { LegalScreen, type LegalDocumentKind } from "./src/features/account/LegalScreen";
import { ActivityScreen } from "./src/features/sections/ActivityScreen";
import { ClientsScreen } from "./src/features/sections/ClientsScreen";
import { ContentScreen } from "./src/features/sections/ContentScreen";
import { FinanceScreen } from "./src/features/sections/FinanceScreen";
import { KnowledgeScreen } from "./src/features/sections/KnowledgeScreen";
import { OrganizationContextStore, type OrganizationContext, type OrganizationSnapshot } from "./src/organizations/context";
import { OrganizationBar } from "./src/organizations/OrganizationBar";
import { AppDrawer } from "./src/components/AppDrawer";
import { languageToggleLabel, layoutDirection, localizedErrorMessage, localizedText, nextMobileLocale, resolveMobileLocale, MOBILE_LOCALE_STORAGE_KEY, type MobileLocale } from "./src/i18n/language";
import { accountChanged, losesOrganizationAccess, runOrganizationOperation, safeOperationError } from "./src/organizations/operation";
import { loadMobileOrganizations } from "./src/services/organizations";
import { isMobileConfigured, supabase } from "./src/config/supabase";
import { wrapWithSentry } from "./src/config/sentry";
import {
  advanceMobileTask,
  convertMobileFindingToTask,
  createMobileTask,
  loadMobileWorkspace,
  deleteMobileNotification,
  markAllMobileNotificationsRead,
  markMobileNotificationRead,
  toggleMobileNotificationRead,
  retryMobileDrawingAnalysis,
  updateMobileFindingDecision,
  updateMobilePlanElementStatus,
  updateMobileReviewCommentStatus,
  uploadMobileDrawing,
  type MobileFindingDecision,
} from "./src/services/workspace";
import type { ArchitecturalFinding, ArchitecturalReviewComment, MobileWorkspaceData, Notification, Task } from "./src/types/domain";

// Keep the configured dark splash (approved transparent lockup, no white
// flash) up until boot resolves to login, workspace, lock, or a visible
// boot error with retry.
if (typeof SplashScreen.preventAutoHideAsync === "function") {
  void SplashScreen.preventAutoHideAsync().catch(() => undefined);
}

const emptyData: MobileWorkspaceData = { projects: [], tasks: [], notifications: [], drawings: [], reviews: [], planElements: [], reviewComments: [] };
type ScreenName = "dashboard" | "projects" | "tasks" | "notifications" | "intelligence" | "architecture" | "createTask" | "timeline" | "search" | "administration" | "governmentTransactions" | "clients" | "content" | "knowledge" | "finance" | "activity" | "account";

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);
  const [loading, setLoading] = useState(false);
  const [screen, setScreen] = useState<ScreenName>("dashboard");
  const [data, setData] = useState<MobileWorkspaceData>(emptyData);
  const [error, setError] = useState<string | null>(null);
  const [organization, setOrganization] = useState<OrganizationSnapshot | null>(null);
  const organizationStore = useRef(new OrganizationContextStore(AsyncStorage, loadMobileOrganizations));
  const authenticatedUser = useRef<string | null>(null);
  const [convertingFindingId, setConvertingFindingId] = useState("");
  const [decidingFindingId, setDecidingFindingId] = useState("");
  const [updatingPlanElementId, setUpdatingPlanElementId] = useState("");
  const [uploadingDrawing, setUploadingDrawing] = useState(false);
  const [retryingDrawingId, setRetryingDrawingId] = useState("");
  const [updatingReviewCommentId, setUpdatingReviewCommentId] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [locale, setLocale] = useState<MobileLocale>("ar");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [legalKind, setLegalKind] = useState<LegalDocumentKind | null>(null);
  // Deadline-notification tap opens government transactions.
  useEffect(() => addNotificationTapListener(() => setScreen("governmentTransactions")), []);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const sessionRevision = useRef(0);
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootAttempt, setBootAttempt] = useState(0);
  const [authLinkError, setAuthLinkError] = useState<string | null>(null);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLocked, setBiometricLocked] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricError, setBiometricError] = useState<string | null>(null);
  const manualSignOut = useRef(false);
  const backgroundedAt = useRef<number | null>(null);
  const biometricPromptedFor = useRef(0);
  const lockEpisode = useRef(0);

  const refresh = useCallback(async (requestedOrganizationId?: string) => {
    if (!session?.user.id) return;
    if (authenticatedUser.current !== session.user.id) return;
    const sessionVersion = sessionRevision.current;
    // Retain the last identity for presentation, but revision guards block writes
    // and tenant data while membership is being revalidated.
    setData(emptyData);
    setConvertingFindingId(""); setDecidingFindingId(""); setUpdatingPlanElementId(""); setUpdatingReviewCommentId(""); setUploadingDrawing(false); setRetryingDrawingId("");
    setLoading(true); setError(null);
    const pending = organizationStore.current.refresh(session.user.id, requestedOrganizationId);
    const requestRevision = organizationStore.current.currentRevision;
    try {
      const next = await pending;
      if (!next || sessionVersion !== sessionRevision.current) return;
      setOrganization(next);
      if (next.selected) {
        const workspaceData = await loadMobileWorkspace(next.selected);
        if (!organizationStore.current.isCurrent(next.revision) || sessionVersion !== sessionRevision.current) return;
        setData(workspaceData);
      }
    } catch (cause) {
      if (sessionVersion === sessionRevision.current && organizationStore.current.isCurrent(requestRevision)) {
        if (losesOrganizationAccess(cause)) { organizationStore.current.clear(); setOrganization(null); setLoading(false); }
        setData(emptyData);
        setError(safeOperationError(cause).message);
      }
    } finally {
      if (sessionVersion === sessionRevision.current && organizationStore.current.isCurrent(requestRevision)) setLoading(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    if (!supabase) { setBooting(false); return; }
    const client = supabase; let active = true;
    async function handleAuthUrl(url: string | null) {
      if (!url) return;
      try {
        const result = await withBootTimeout(completeMobileAuthUrl(client, url));
        if (active && result.handled && result.error) setAuthLinkError(result.error);
      } catch {
        if (active) setAuthLinkError(BOOT_FAILED_MESSAGE);
      }
    }
    void (async () => {
      try {
        await handleAuthUrl(await withBootTimeout(getInitialAuthUrl()));
        const revision = sessionRevision.current;
        const [{ data: result, error: sessionError }, lockEnabled] = await withBootTimeout(Promise.all([
          client.auth.getSession(),
          loadBiometricLockEnabled().catch(() => false),
        ]));
        if (!active) return;
        if (sessionError) throw sessionError;
        setBiometricEnabled(lockEnabled);
        if (revision === sessionRevision.current) {
          authenticatedUser.current = result.session?.user.id ?? null;
          setSession(result.session);
          // Existing session + opt-in lock: gate the workspace behind
          // Face ID/fingerprint before any tenant UI is shown.
          if (result.session && lockEnabled) { lockEpisode.current += 1; setBiometricLocked(true); }
        }
        setBootError(null);
      } catch (cause) {
        if (!active) return;
        if (isSessionExpiredError(cause)) {
          authenticatedUser.current = null;
          setSession(null);
          setAuthLinkError(SESSION_EXPIRED_MESSAGE);
          setBootError(null);
        } else {
          // Visible failure with retry instead of an endless spinner.
          setBootError(BOOT_FAILED_MESSAGE);
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    const urlListener = Linking.addEventListener("url", ({ url }) => { void handleAuthUrl(url); });
    const { data: authListener } = client.auth.onAuthStateChange((event, nextSession) => {
      sessionRevision.current += 1;
      const changed = accountChanged(authenticatedUser.current, nextSession?.user.id ?? null);
      if (changed) organizationStore.current.clear();
      authenticatedUser.current = nextSession?.user.id ?? null;
      setSession(nextSession); setSignOutError(null);
      if (nextSession) setAuthLinkError(null);
      if (event === "SIGNED_OUT") {
        setBiometricLocked(false);
        if (!manualSignOut.current) setAuthLinkError(SESSION_EXPIRED_MESSAGE);
        manualSignOut.current = false;
      }
      if (changed) { setScreen("dashboard"); setOrganization(null); setData(emptyData); setError(null); setLoading(false); }
    });
    return () => { active = false; urlListener.remove(); authListener.subscription.unsubscribe(); };
  }, [bootAttempt]);

  // Hide the splash only once boot has resolved to a real screen.
  useEffect(() => {
    if (!booting && typeof SplashScreen.hideAsync === "function") {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [booting]);

  // Keep the session fresh while foregrounded; pause refresh timers in the
  // background (Supabase React Native guidance) and resume on return.
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    if (AppState.currentState === "active") void client.auth.startAutoRefresh?.();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void client.auth.startAutoRefresh?.();
        if (shouldRelock(biometricEnabled, backgroundedAt.current)) {
          lockEpisode.current += 1;
          setBiometricLocked(true);
        }
        backgroundedAt.current = null;
      } else {
        void client.auth.stopAutoRefresh?.();
        if (backgroundedAt.current === null) backgroundedAt.current = Date.now();
      }
    });
    return () => listener.remove();
  }, [biometricEnabled]);

  async function unlockWithBiometric() {
    if (biometricBusy) return;
    setBiometricBusy(true); setBiometricError(null);
    try {
      const result = await authenticateBiometric(locale);
      if (result.success) {
        setBiometricLocked(false);
      } else if (result.unavailable) {
        // Unavailable biometrics must never lock the user out of a valid
        // session; the account screen explains and can disable the lock.
        setBiometricLocked(false);
        setBiometricError("القياسات الحيوية غير متاحة على هذا الجهاز حالياً، فلم يُقفل التطبيق.");
      } else {
        setBiometricError("لم يكتمل التحقق. حاول مرة أخرى أو استخدم رمز الجهاز.");
      }
    } catch {
      setBiometricError("لم يكتمل التحقق. حاول مرة أخرى أو استخدم رمز الجهاز.");
    } finally { setBiometricBusy(false); }
  }

  // Prompt once automatically per lock episode; retries stay manual.
  useEffect(() => {
    if (biometricLocked && session && !booting && biometricPromptedFor.current !== lockEpisode.current) {
      biometricPromptedFor.current = lockEpisode.current;
      void unlockWithBiometric();
    }
    // unlockWithBiometric is stable enough for this one-shot prompt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biometricLocked, session, booting]);

  async function toggleBiometricLock() {
    if (biometricBusy) return;
    setBiometricBusy(true); setBiometricError(null);
    try {
      if (!biometricEnabled && !(await isBiometricAvailable())) {
        setBiometricError("Face ID أو البصمة غير مفعّلة على هذا الجهاز. فعّلها من إعدادات الجهاز أولاً.");
        return;
      }
      const result = await authenticateBiometric(locale);
      if (!result.success) {
        setBiometricError("لم يكتمل التحقق، فلم يتغيّر إعداد القفل.");
        return;
      }
      const next = !biometricEnabled;
      await saveBiometricLockEnabled(next);
      setBiometricEnabled(next);
      if (!next) setBiometricLocked(false);
    } catch {
      setBiometricError("تعذر تغيير إعداد القفل. حاول مرة أخرى.");
    } finally { setBiometricBusy(false); }
  }

  useEffect(() => { if (session) void refresh(); }, [session, refresh]);
  useEffect(() => { let active = true; void AsyncStorage.getItem(MOBILE_LOCALE_STORAGE_KEY).then((value) => { if (active) setLocale(resolveMobileLocale(value)); }).catch(() => undefined); return () => { active = false; }; }, []);
  function toggleLocale() { setLocale((current) => { const next = nextMobileLocale(current); void AsyncStorage.setItem(MOBILE_LOCALE_STORAGE_KEY, next).catch(() => undefined); return next; }); }
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => { if (state === "active" && session) void refresh(); });
    return () => listener.remove();
  }, [session, refresh]);

  async function signOut() {
    if (!supabase || signingOut) return;
    setSigningOut(true); setSignOutError(null);
    manualSignOut.current = true;
    try {
      const { error: signOutFailure } = await supabase.auth.signOut();
      if (signOutFailure) throw signOutFailure;
      // The existing auth listener clears session/navigation/workspace state.
    } catch {
      manualSignOut.current = false;
      setSignOutError("تعذر تسجيل الخروج. يرجى المحاولة مرة أخرى.");
    } finally { setSigningOut(false); }
  }

  function activeOrganization() {
    if (!organization?.selected || organization.userId !== authenticatedUser.current || !organizationStore.current.isCurrent(organization.revision)) throw new Error("Active organization required");
    return organization;
  }
  async function operate<T>(operation: (context: OrganizationContext) => Promise<T>, after?: () => void): Promise<T> {
    const snapshot = activeOrganization();
    const revision = sessionRevision.current;
    const current = () => revision === sessionRevision.current && organizationStore.current.isCurrent(snapshot.revision);
    return runOrganizationOperation(() => operation(snapshot.selected!), current,
      async () => { after?.(); await refresh(); },
      (cause, invalidate) => {
        if (invalidate) { organizationStore.current.clear(); setOrganization(null); setData(emptyData); }
        setError(safeOperationError(cause).message);
      });
  }
  async function readNotification(id: string) { try { await operate((context) => markMobileNotificationRead(context, id)); } catch { /* Error displayed only for the current context. */ } }
  async function markAllNotifications() { try { await operate((context) => markAllMobileNotificationsRead(context)); } catch { /* Error displayed only for the current context. */ } }
  async function toggleNotification(notification: Notification) { try { await operate((context) => toggleMobileNotificationRead(context, notification)); } catch { /* Error displayed only for the current context. */ } }
  async function deleteNotification(id: string) { try { await operate((context) => deleteMobileNotification(context, id)); } catch { /* Error displayed only for the current context. */ } }
  async function createTask(input: NewTaskInput) { await operate((context) => createMobileTask(context, input), () => setScreen("tasks")); }
  async function advanceTask(task: Task) { try { await operate((context) => advanceMobileTask(context, task)); } catch { /* Error displayed by operate. */ } }
  async function convertFinding(finding: ArchitecturalFinding, projectId: string) {
    if (!session) return;
    const actionRevision = activeOrganization().revision;
    setConvertingFindingId(finding.id);
    try {
      await operate((context) => convertMobileFindingToTask(context, projectId, finding));
    } catch {
      // Stale operations must not update another organization's error state.
    } finally {
      if (organizationStore.current.isCurrent(actionRevision)) setConvertingFindingId("");
    }
  }
  async function decideFinding(finding: ArchitecturalFinding, status: MobileFindingDecision) {
    if (!session) return;
    const actionRevision = activeOrganization().revision;
    setDecidingFindingId(finding.id);
    try {
      await operate((context) => updateMobileFindingDecision(context, finding, status));
    } catch {
      // Error is scoped by operate.
    } finally {
      if (organizationStore.current.isCurrent(actionRevision)) setDecidingFindingId("");
    }
  }
  async function decidePlanElement(elementId: string, status: "confirmed" | "rejected") {
    if (!session) return;
    const actionRevision = activeOrganization().revision;
    setUpdatingPlanElementId(elementId);
    try {
      await operate((context) => updateMobilePlanElementStatus(context, elementId, status));
    } catch {
      // Error is scoped by operate.
    } finally {
      if (organizationStore.current.isCurrent(actionRevision)) setUpdatingPlanElementId("");
    }
  }
  async function decideReviewComment(comment: ArchitecturalReviewComment, status: ArchitecturalReviewComment["status"]) {
    if (!session) return;
    const actionRevision = activeOrganization().revision;
    setUpdatingReviewCommentId(comment.id);
    try {
      await operate((context) => updateMobileReviewCommentStatus(context, comment.id, status));
    } catch {
      // Error is scoped by operate.
    } finally {
      if (organizationStore.current.isCurrent(actionRevision)) setUpdatingReviewCommentId("");
    }
  }
  async function uploadDrawing(input: { projectId: string; revision: string; uri: string; name: string; mimeType: string; size: number }) {
    if (!session) return { drawingId: "", analysisStatus: "needs_better_source" as const, detectedElements: 0, failureCode: null, retryable: false };
    const actionRevision = activeOrganization().revision;
    setUploadingDrawing(true);
    try {
      return await operate((context) => uploadMobileDrawing(context, input.projectId, input.revision, input));
    } finally {
      if (organizationStore.current.isCurrent(actionRevision)) setUploadingDrawing(false);
    }
  }
  async function retryDrawing(drawingId: string) {
    const actionRevision = activeOrganization().revision;
    setRetryingDrawingId(drawingId);
    try {
      return await operate((context) => retryMobileDrawingAnalysis(context, drawingId));
    } finally {
      if (organizationStore.current.isCurrent(actionRevision)) setRetryingDrawingId("");
    }
  }

  if (booting) return <LocaleProvider locale={locale}><View style={[styles.center, { direction: layoutDirection(locale) }]}><StatusBar style="light" /><ActivityIndicator color={tokens.colors.primary} size="large" /></View></LocaleProvider>;
  if (bootError) return <LocaleProvider locale={locale}><View style={[styles.center, { direction: layoutDirection(locale) }]}><StatusBar style="light" /><Text accessibilityRole="alert" style={styles.bootErrorText}>{localizedErrorMessage(bootError, locale)}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "إعادة المحاولة", "Retry")} onPress={() => { setBootError(null); setBooting(true); setBootAttempt((attempt) => attempt + 1); }} style={styles.retryButton}><Text style={styles.retryText}>{localizedText(locale, "إعادة المحاولة", "Retry")}</Text></TouchableOpacity></View></LocaleProvider>;
  if (!isMobileConfigured || !session) return <LocaleProvider locale={locale}><StatusBar style="light" /><LoginScreen initialError={authLinkError} locale={locale} /></LocaleProvider>;
  if (biometricLocked) return <LocaleProvider locale={locale}><View style={[styles.center, { direction: layoutDirection(locale) }]}><StatusBar style="light" /><Text style={styles.bootErrorText}>{localizedText(locale, "التطبيق مقفل بـFace ID أو البصمة", "The app is locked with Face ID or fingerprint")}</Text>{biometricError ? <Text accessibilityRole="alert" style={styles.lockErrorText}>{localizedErrorMessage(biometricError, locale)}</Text> : null}<TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "فتح بـFace ID أو البصمة", "Unlock with Face ID or fingerprint")} disabled={biometricBusy} onPress={() => void unlockWithBiometric()} style={styles.retryButton}><Text style={styles.retryText}>{biometricBusy ? localizedText(locale, "جارٍ التحقق…", "Verifying…") : localizedText(locale, "فتح بـFace ID / البصمة", "Unlock with Face ID / fingerprint")}</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "تسجيل الخروج والدخول بكلمة المرور", "Sign out and sign in with password")} disabled={signingOut} onPress={() => void signOut()} style={styles.lockSignOutButton}><Text style={styles.lockSignOutText}>{localizedText(locale, "تسجيل الخروج والدخول بكلمة المرور", "Sign out and sign in with password")}</Text></TouchableOpacity></View></LocaleProvider>;

  // Render no cached tenant data while validating membership or after user change.
  const organizationReady = organization?.userId === session.user.id && Boolean(organization.selected) && organizationStore.current.isCurrent(organization.revision);

  return <LocaleProvider locale={locale}><SafeAreaView style={[styles.app, { direction: layoutDirection(locale) }]}>
    <StatusBar style="light" />
    {/* One coordinated top bar per owner (2027-01-01): menu + language on
        one side, the approved app lockup centered between them and the
        account button on the other side, then the organization bar.
        Equal flex side zones keep the lockup truly centered in RTL and
        English alike; the lockup artwork itself is unchanged. */}
    <View style={styles.topBar}>
      <View style={styles.topBarSide}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "فتح القائمة", "Open menu")} accessibilityState={{ expanded: drawerOpen }} onPress={() => setDrawerOpen(true)} style={styles.headerButton}><Text style={styles.menuIcon}>☰</Text></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "تغيير اللغة إلى الإنجليزية", "Switch language to Arabic")} onPress={toggleLocale} style={styles.headerButton}><Text numberOfLines={1} style={styles.languageText}>🌐 {languageToggleLabel(locale)}</Text></TouchableOpacity>
      </View>
      <Image source={require("../brand/basoul/assets/product-lockups/BASOUL_OS_Lockup_Transparent.png")} style={styles.brandLockup} resizeMode="contain" accessible accessibilityLabel="BASOUL OS" />
      <View style={[styles.topBarSide, styles.topBarSideEnd]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizedText(locale, "الحساب", "Account")} onPress={() => setScreen("account")} style={styles.accountButton}><Text numberOfLines={1} style={styles.accountText}>{localizedText(locale, "الحساب", "Account")}</Text></TouchableOpacity>
      </View>
    </View>
    <OrganizationBar locale={locale} snapshot={organization?.userId === session.user.id ? organization : null} busy={loading} onRefresh={() => void refresh()} onSelect={(id) => { setScreen("dashboard"); void refresh(id); }} />
    {error ? <View style={styles.errorBar}><Text style={styles.errorText}>{localizedErrorMessage(error, locale)}</Text><TouchableOpacity onPress={() => setError(null)}><Text style={styles.dismiss}>?</Text></TouchableOpacity></View> : null}
    {organizationReady ? <>
    {screen === "dashboard" ? <DashboardScreen data={data} locale={locale} onNavigate={setScreen} onRefresh={() => void refresh()} refreshing={loading} /> : null}
    {screen === "projects" ? <ProjectsScreen projects={data.projects} locale={locale} onBack={() => setScreen("dashboard")} /> : null}
    {screen === "tasks" ? <TasksScreen tasks={data.tasks} projects={data.projects} locale={locale} onBack={() => setScreen("dashboard")} onCreate={() => setScreen("createTask")} onAdvance={(task) => void advanceTask(task)} /> : null}
    {screen === "notifications" ? <NotificationsScreen notifications={data.notifications} locale={locale} onBack={() => setScreen("dashboard")} onRead={readNotification} onToggleRead={toggleNotification} onMarkAll={markAllNotifications} onDelete={deleteNotification} /> : null}
    {screen === "intelligence" ? <CommandCenterScreen data={data} locale={locale} onBack={() => setScreen("dashboard")} /> : null}
    {screen === "architecture" ? <ArchitectureReviewScreen data={data} locale={locale} onBack={() => setScreen("dashboard")} onConvertFinding={(finding, projectId) => void convertFinding(finding, projectId)} convertingFindingId={convertingFindingId} onDecideFinding={(finding, status) => void decideFinding(finding, status)} decidingFindingId={decidingFindingId} onDecidePlanElement={(elementId, status) => void decidePlanElement(elementId, status)} updatingPlanElementId={updatingPlanElementId} onUpdateReviewComment={(comment, status) => void decideReviewComment(comment, status)} updatingReviewCommentId={updatingReviewCommentId} onUploadDrawing={uploadDrawing} uploadingDrawing={uploadingDrawing} onRetryDrawing={retryDrawing} retryingDrawingId={retryingDrawingId} /> : null}
    {screen === "createTask" ? <CreateTaskScreen projects={data.projects} locale={locale} onCancel={() => setScreen("dashboard")} onSubmit={createTask} /> : null}
    {screen === "timeline" ? <TimelineScreen data={data} locale={locale} onBack={() => setScreen("dashboard")} /> : null}
    {screen === "search" ? <GlobalSearchScreen data={data} locale={locale} onBack={() => setScreen("dashboard")} /> : null}
    {screen === "administration" ? <AdministrationScreen context={organization!.selected!} role={organization!.selected!.role} locale={locale} onBack={() => setScreen("dashboard")} onOrganizationChanged={() => void refresh()} /> : null}
    {screen === "governmentTransactions" ? <GovernmentTransactionsScreen context={organization!.selected!} locale={locale} onBack={() => setScreen("dashboard")} /> : null}
      {screen === "clients" ? <ClientsScreen context={organization!.selected!} onBack={() => setScreen("dashboard")} /> : null} {screen === "content" ? <ContentScreen context={organization!.selected!} projects={data.projects} onBack={() => setScreen("dashboard")} /> : null} {screen === "knowledge" ? <KnowledgeScreen context={organization!.selected!} onBack={() => setScreen("dashboard")} /> : null} {screen === "finance" ? <FinanceScreen context={organization!.selected!} projects={data.projects} onBack={() => setScreen("dashboard")} /> : null} {screen === "activity" ? <ActivityScreen context={organization!.selected!} onBack={() => setScreen("dashboard")} onNavigate={setScreen} /> : null}
      
    </> : null}
    {screen === "account" && legalKind ? <LegalScreen kind={legalKind} locale={locale} onBack={() => setLegalKind(null)} /> : null}
    {screen === "account" && !legalKind ? <AccountScreen email={session.user.email} locale={locale} onBack={() => setScreen("dashboard")} onOpenLegal={setLegalKind} onSignOut={signOut} signingOut={signingOut} error={signOutError} biometricLockEnabled={biometricEnabled} biometricBusy={biometricBusy} biometricError={biometricError} onToggleBiometricLock={() => void toggleBiometricLock()} /> : null}
    <View style={styles.footer}><Text style={styles.version}>{`v${appConfig.expo.version} (${Platform.OS === "ios" ? appConfig.expo.ios.buildNumber : appConfig.expo.android.versionCode})`}</Text></View>
    <AppDrawer open={drawerOpen} locale={locale} current={screen} organizationName={organization?.userId === session.user.id ? organization.selected?.name ?? null : null} onClose={() => setDrawerOpen(false)} onNavigate={setScreen} />
  </SafeAreaView></LocaleProvider>;
}

export default wrapWithSentry(App);

const styles = StyleSheet.create({ app: { flex: 1, backgroundColor: tokens.colors.background }, topBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: tokens.space.md, paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight ?? 0 : tokens.space.sm }, topBarSide: { flex: 1, flexDirection: "row", alignItems: "center", gap: tokens.space.xs }, topBarSideEnd: { justifyContent: "flex-end" }, brandLockup: { width: 140, height: 27 }, headerButton: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, paddingHorizontal: tokens.space.sm }, menuIcon: { color: tokens.colors.textPrimary, fontSize: tokens.typography.size.xl, fontWeight: "900" }, languageText: { color: tokens.colors.accentText, fontSize: tokens.typography.size.sm, fontWeight: "900" }, accountButton: { minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: tokens.space.md }, accountText: { color: tokens.colors.textPrimary, fontWeight: "700", textAlign: "auto" }, center: { flex: 1, backgroundColor: tokens.colors.background, alignItems: "center", justifyContent: "center" }, errorBar: { backgroundColor: tokens.colors.dangerSubtle, paddingHorizontal: 16, paddingVertical: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, errorText: { color: tokens.colors.danger, flex: 1, textAlign: "auto" }, dismiss: { color: tokens.colors.danger, fontSize: 24, marginStart: 12 }, footer: { borderTopWidth: 1, borderTopColor: tokens.colors.border, paddingHorizontal: 18, paddingVertical: 10, flexDirection: "row", justifyContent: "space-between", backgroundColor: tokens.colors.surface }, version: { color: tokens.colors.muted, fontSize: 11, writingDirection: "ltr" }, bootErrorText: { color: tokens.colors.textPrimary, fontSize: 18, fontWeight: "800", textAlign: "center", lineHeight: 28, paddingHorizontal: 24 }, lockErrorText: { color: tokens.colors.danger, textAlign: "center", lineHeight: 22, paddingHorizontal: 24, marginTop: 12 }, retryButton: { minHeight: 48, marginTop: 20, paddingHorizontal: 24, justifyContent: "center", borderRadius: 12, backgroundColor: tokens.colors.primary }, retryText: { color: tokens.colors.textPrimary, fontWeight: "900", fontSize: 16 }, lockSignOutButton: { minHeight: 48, marginTop: 12, paddingHorizontal: 24, justifyContent: "center" }, lockSignOutText: { color: tokens.colors.muted, fontWeight: "700" } });
