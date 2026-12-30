import Image from "next/image";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

/* Phone screenshots of balitaoftheweek.com, 780 by 1560. */
const SCREENS = [
  {
    image: "/balita/screens/cover.webp",
    alt: "The Balita of the Week home page, with the week's cover and a Start the quiz button",
  },
  {
    image: "/balita/screens/question.webp",
    alt: "A multiple-choice question about a volleyball championship",
  },
  {
    image: "/balita/screens/answer.webp",
    alt: "The same question answered correctly, with a short explanation and links to news articles",
  },
  {
    image: "/balita/screens/score.webp",
    alt: "The score page, with the score as a sticker on the cover",
  },
  {
    image: "/balita/screens/archive.webp",
    alt: "The covers of four past quizzes",
  },
];

/** Screens of the quiz, to swipe or step through. */
export function BalitaGallery() {
  return (
    <section
      aria-labelledby="balita-gallery-heading"
      className="mx-auto w-full max-w-5xl px-4 pt-4 pb-14 @2xl:px-8"
    >
      <Carousel
        opts={{ align: "start", dragFree: true }}
        aria-labelledby="balita-gallery-heading"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2
            id="balita-gallery-heading"
            className="pb-0 text-2xl font-semibold tracking-tight"
          >
            Screenshots
          </h2>
          <div className="flex shrink-0 gap-2">
            <CarouselPrevious className="static size-11 translate-none" />
            <CarouselNext className="static size-11 translate-none" />
          </div>
        </div>
        <CarouselContent>
          {SCREENS.map(({ image, alt }) => (
            <CarouselItem key={image} className="basis-[66%] @md:basis-[252px]">
              <Image
                src={image}
                alt={alt}
                width={780}
                height={1560}
                sizes="260px"
                className="h-auto w-full rounded-xl border"
                draggable={false}
              />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </section>
  );
}
