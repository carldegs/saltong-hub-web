export { default, metadata } from "@/app/patch-notes/page";

export const dynamic = "force-static";
// Recent posts show a relative date ("2 days ago"), so refresh hourly.
export const revalidate = 3600;
