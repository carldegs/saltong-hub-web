// Shared pages are prerendered, so their HTML can't know who is visiting.
// This runs before the first paint and marks <html> when a Supabase session
// cookie exists. The `signed-in:` CSS variant then shows account placeholders
// instead of "Log in". It only picks a placeholder and never grants access.
export const RECENT_GROUPS_COUNT_KEY = "sidebar-groups-count";

export const SESSION_HINT_SCRIPT = `try{if(/(?:^|; )sb-[^=;]+-auth-token(?:\\.\\d+)?=./.test(document.cookie)){var d=document.documentElement;d.dataset.signedIn="";var n=localStorage.getItem("${RECENT_GROUPS_COUNT_KEY}");if(/^[0-3]$/.test(n))d.style.setProperty("--sidebar-groups",n)}}catch(e){}`;

export function setSessionHint(signedIn: boolean) {
  if (signedIn) {
    document.documentElement.dataset.signedIn = "";
  } else {
    delete document.documentElement.dataset.signedIn;
  }
}
