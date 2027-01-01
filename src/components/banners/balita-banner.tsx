import { Play } from "lucide-react";
import { useId } from "react";
import { BalitaCoverFan } from "@/features/balita/components/balita-cover-fan";
import styles from "@/features/balita/components/balita.module.css";
import { balitaUrl } from "@/features/balita/config";
import { balitaDisplay, balitaSans } from "@/features/balita/fonts";
import { cn } from "@/lib/utils";
import TrackedLink from "../shared/tracked-link";

export default function BalitaBanner({
  placement = "home_banner",
}: {
  placement?: "home_banner" | "results_banner";
}) {
  const headingId = useId();

  return (
    <div
      className={cn(
        "@container w-full",
        placement === "home_banner" && "pt-8 @xl:pt-10"
      )}
    >
      <section
        aria-labelledby={headingId}
        className={cn(
          styles.banner,
          styles.paper,
          balitaSans.className,
          "flex flex-col items-center gap-11 rounded-2xl px-5 pb-7 text-[#c9bddb] @3xl:h-[296px] @3xl:flex-row @3xl:justify-between @3xl:gap-8 @3xl:py-0 @3xl:pr-9 @3xl:pl-12"
        )}
      >
        <BalitaCoverFan className="w-full max-w-[440px] min-w-0 @3xl:order-last @3xl:flex-1" />

        <div className="flex w-full flex-col @3xl:w-auto @3xl:max-w-[440px] @3xl:items-start">
          <h2
            id={headingId}
            className={cn(
              balitaDisplay.className,
              "pb-0 text-[38px] leading-none font-normal tracking-[-0.01em] text-balance text-[#f3ecfa] @3xl:text-[44px] @5xl:text-[54px]"
            )}
          >
            In the loop ka ba?
          </h2>
          <p className="mt-3.5 max-w-[420px] text-[17px] leading-[1.4] text-pretty @5xl:text-[19px]">
            Find out with Balita of the Week, our quiz on the week&rsquo;s
            biggest news. New every Friday Noon, Manila Time.
          </p>
          <TrackedLink
            href={balitaUrl(placement)}
            event="button_click"
            eventParams={{
              location:
                placement === "home_banner" ? "balita_banner" : placement,
              action: "open_balita",
            }}
            className={cn(
              styles.button,
              "mt-5 inline-flex min-h-12 items-center justify-center gap-2.5 px-5.5 py-2 text-[17px] font-bold text-[#0d0618] outline-offset-3 outline-[#b6ff33] focus-visible:outline-2"
            )}
          >
            <Play aria-hidden="true" className="size-4 fill-current" />
            Take the quiz
          </TrackedLink>
        </div>
      </section>
    </div>
  );
}
