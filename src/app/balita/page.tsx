import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import HomeNavbarBrand from "@/app/components/home-navbar-brand";
import { Navbar } from "@/components/shared/navbar";
import { Button } from "@/components/ui/button";
import { BalitaCover } from "@/features/balita/components/balita-cover";
import { balitaUrl } from "@/features/balita/config";
import { canonicalUrl, pageIndexingMetadata } from "@/lib/seo";
import { BalitaGallery } from "./balita-gallery";

const TITLE = "Balita of the Week: The Weekly News Quiz";
const DESCRIPTION =
  "How well do you know this week's news? Take the weekly news quiz from the maker of Saltong, with a new one every Friday at noon.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  ...pageIndexingMetadata("/balita", true),
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: canonicalUrl("/balita"),
    images: [
      {
        url: "/balita/preview.jpg",
        width: 1200,
        height: 630,
        alt: "Balita of the Week",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

const STEPS = [
  {
    title: "Answer",
    text: "Take a short quiz on the week’s biggest stories in the Philippines and around the world. You don’t need an account.",
  },
  {
    title: "Learn",
    text: "After each answer, read a quick explanation of the story, with links to the news articles behind it.",
  },
  {
    title: "Compare",
    text: "Get your score, see how you did against other players, and share it. Missed a week? Past quizzes stay up.",
  },
];

export default function BalitaPage() {
  return (
    <>
      <Navbar>
        <HomeNavbarBrand />
      </Navbar>
      <main className="@container flex-1 overflow-hidden">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-12 px-4 py-10 @2xl:flex-row @2xl:justify-center @2xl:gap-[clamp(48px,8cqw,88px)] @2xl:px-8 @2xl:py-14">
          <div className="relative w-[min(46%,180px)] shrink-0 @2xl:w-[min(32cqw,280px)]">
            <BalitaCover
              cover="purple"
              eager
              sizes="280px"
              className="absolute inset-0 rotate-8"
            />
            <BalitaCover
              cover="green"
              eager
              sizes="280px"
              className="absolute inset-0 rotate-3"
            />
            <BalitaCover
              cover="lime"
              eager
              sizes="280px"
              className="-rotate-3"
            />
          </div>
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-4xl">
              How well do you know this week&rsquo;s news?
            </h1>
            <p className="text-muted-foreground mt-3 text-pretty">
              Balita of the Week is a news quiz from the maker of Saltong.
              There&rsquo;s a new one every Friday at noon, Manila time.
            </p>
            <Button
              asChild
              size="lg"
              className="mt-6 w-full font-bold sm:w-auto"
            >
              <a href={balitaUrl("balita_page")}>
                Go to Balita of the Week
                <ArrowUpRight aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
        <BalitaGallery />
        <section
          aria-labelledby="balita-steps-heading"
          className="mx-auto w-full max-w-5xl px-4 pb-14 @2xl:px-8"
        >
          <h2
            id="balita-steps-heading"
            className="mb-5 pb-0 text-2xl font-semibold tracking-tight"
          >
            How it works
          </h2>
          <ol className="grid gap-6 @2xl:grid-cols-3 @2xl:gap-8">
            {STEPS.map(({ title, text }) => (
              <li key={title}>
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="text-muted-foreground mt-1 text-pretty">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
