export const SESSION_HINT_COOKIE = "tvtrac_has_session";
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

/**
 * Sets a lightweight, non-sensitive cookie on the frontend origin so Next.js
 * proxy.ts can redirect returning users from "/" to "/discover" before rendering
 * the landing page.
 */
export function setSessionHint(): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_HINT_COOKIE}=1; Path=/; Max-Age=${SEVEN_DAYS_SECONDS}; SameSite=Lax${secure}`;
}

export function clearSessionHint(): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}
