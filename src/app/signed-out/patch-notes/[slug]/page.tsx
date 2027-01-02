export {
  default,
  generateMetadata,
  generateStaticParams,
} from "@/app/patch-notes/[slug]/page";

export const dynamic = "force-static";
export const dynamicParams = false;
// Recent posts show a relative date ("2 days ago"), so refresh hourly.
export const revalidate = 3600;
