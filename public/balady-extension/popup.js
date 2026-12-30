// Popup only — no background worker, no content script, no storage.
// Reading happens solely on the owner's explicit button press inside
// a Balady tab (activeTab is granted by clicking the extension icon),
// and rows go to OS in the URL fragment for human review before save.
import {
  BALADY_ASSISTANT_OS_ORIGIN,
  collectBaladyRowsFromPage,
  encodeBaladyAssistantHash,
  isBaladyHostname,
} from "./extractor.mjs";

// Balady Business (بلدي أعمال) portal; it redirects to the unified SSO
// login. Never hardcode a one-time SSO authorize URL (nonce/state).
const BALADY_PORTAL_URL = "https://business.balady.gov.sa/";

const statusEl = document.getElementById("status");
const notBaladyEl = document.getElementById("state-not-balady");
const baladyEl = document.getElementById("state-balady");
const openBaladyButton = document.getElementById("open-balady");
const readButton = document.getElementById("read-rows");

function setStatus(message, kind = "") {
  statusEl.textContent = message;
  statusEl.className = kind;
}

let activeTab = null;

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab ?? null;
  let hostname = "";
  try {
    hostname = new URL(activeTab?.url ?? "").hostname;
  } catch {
    hostname = "";
  }
  const onBalady = isBaladyHostname(hostname);
  baladyEl.hidden = !onBalady;
  notBaladyEl.hidden = onBalady;
}

openBaladyButton.addEventListener("click", async () => {
  await chrome.tabs.create({ url: BALADY_PORTAL_URL });
  window.close();
});

readButton.addEventListener("click", async () => {
  if (!activeTab?.id) {
    setStatus("تعذر الوصول إلى التبويب الحالي — أعد فتح الإضافة من صفحة بلدي.", "error");
    return;
  }
  readButton.disabled = true;
  setStatus("جارٍ قراءة الطلبات الظاهرة…");
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: activeTab.id },
      func: collectBaladyRowsFromPage,
    });
    const rows = Array.isArray(injection?.result) ? injection.result : [];
    if (!rows.length) {
      setStatus(
        "لم أجد طلبات بحالات في هذه الصفحة. تأكد أنك سجلت دخولك وأنك في قائمة «طلباتي» وأن الطلبات ظاهرة، ثم اضغط مرة أخرى.",
        "error",
      );
      readButton.disabled = false;
      return;
    }
    await chrome.tabs.create({
      url: `${BALADY_ASSISTANT_OS_ORIGIN}/${encodeBaladyAssistantHash(rows)}`,
    });
    // Keep the popup open with the count + pagination guidance: only
    // the visible page was read; scrolling/paging then pressing read
    // again merges into the same OS review without duplicates.
    setStatus(
      `قُرئ ${rows.length} طلباً من هذه الصفحة وأُرسل إلى OS للمزامنة التلقائية. `
      + "إن بقيت طلبات: مرّر القائمة أو قلّب للصفحة التالية ثم اضغط القراءة "
      + "مرة أخرى — كل قراءة دفعة مزامنة مستقلة بملخصها. "
      + "تُنشأ/تُحدّث البنود النظيفة تلقائياً في OS، والاستثناءات وحدها تنتظر قرارك، ويمكن التراجع عن الدفعة.",
      "success",
    );
    readButton.disabled = false;
  } catch {
    setStatus(
      "تعذرت القراءة من هذه الصفحة. تأكد أنك داخل بلدي أعمال بعد تسجيل الدخول وفي قائمة «طلباتي»، ثم اضغط مرة أخرى.",
      "error",
    );
    readButton.disabled = false;
  }
});

init().catch(() => {
  notBaladyEl.hidden = false;
  setStatus("تعذر فحص التبويب الحالي — افتح بلدي أعمال ثم اضغط أيقونة الإضافة.", "error");
});
