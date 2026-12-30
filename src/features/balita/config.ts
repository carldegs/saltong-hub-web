export const BALITA_URL = "https://www.balitaoftheweek.com/";

/** Adds where on Saltong Hub the visitor came from. */
export function balitaUrl(placement: string) {
  const url = new URL(BALITA_URL);
  url.searchParams.set("utm_source", "saltong");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_content", placement);
  return url.toString();
}
