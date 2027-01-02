// Mobile 3D architecture viewer — pure navigation policy, shared by the
// mobile WebView screen and tests.
//
// Feasibility (2027-01-02, owner parity definition: no felt service
// difference between web and mobile): the saved-scene 3D experience is the
// Pascal editor/viewer, a DOM + WebGL (three.js) surface that already runs
// authenticated at os.basoul.net/architecture and loads the organization's
// saved CAD scene. It cannot run as native React Native without a second
// 3D engine (expo-gl + a Pascal port), which would be a *different, lesser*
// service. The full-service route is therefore embedding that exact page in
// the app's existing react-native-webview (already shipped for Balady):
// same scene, same tools, touch orbit/pan/zoom — not a reduced preview.
// Declared remaining difference: the WebView session is separate from the
// mobile Supabase session, so the user signs in once inside the viewer
// (cookies persist in the WebView). The mobile session token is never
// injected into the page.

export const ARCHITECTURE_WEB_URL = "https://os.basoul.net/architecture";
export const ARCHITECTURE_WEB_HOST = "os.basoul.net";

/**
 * Only BASOUL OS itself and the Supabase auth endpoints it redirects to may
 * load inside the viewer. Everything else (external links, downloads,
 * look-alike hosts) is refused so the embedded authenticated surface can
 * never be navigated away to a third party.
 */
export function isAllowedArchitectureNavigation(url) {
  if (typeof url !== "string" || !url) return false;
  if (url === "about:blank") return true;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (host === ARCHITECTURE_WEB_HOST) return true;
  // Supabase auth (sign-in / email-link / OAuth callbacks) for this project.
  if (host.endsWith(".supabase.co")) return true;
  return false;
}
