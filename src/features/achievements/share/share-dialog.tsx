"use client";

import { CopyIcon, DownloadIcon, Share2Icon } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { sendEvent } from "@/lib/analytics";
import type { Achievement } from "../types";
import { drawShareImage } from "./draw-share-image";
import { ShareImage } from "./share-image";
import { getShareFileName, getShareText } from "./share-text";

export type ShareSource = "results" | "badge_page";

function ShareSheet({
  achievements,
  source,
}: {
  achievements: Achievement[];
  source: ShareSource;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const text = getShareText(achievements);
  const hasShareMenu = typeof navigator.share === "function";

  // Browsers only open the share menu right after a tap, so the image has to be
  // ready before then.
  const prepare = useCallback(
    (svg: SVGSVGElement | null) => {
      if (!svg) return;
      let closed = false;
      drawShareImage(svg).then(
        (blob) => {
          if (closed) return;
          setFile(
            new File([blob], getShareFileName(achievements), {
              type: "image/png",
            })
          );
        },
        (error) => {
          console.error("Could not draw the share image", error);
          if (!closed) setFailed(true);
        }
      );
      return () => {
        closed = true;
      };
    },
    [achievements]
  );

  const track = (action: "share" | "save" | "copy") =>
    sendEvent("achievement_share", {
      achievementId: achievements.map(({ id }) => id).join(","),
      source,
      action,
    });

  const share = async () => {
    track("share");
    const withImage = file && { files: [file], text };
    try {
      await navigator.share(
        withImage && navigator.canShare?.(withImage) ? withImage : { text }
      );
    } catch (error) {
      // Closing the share menu isn't a problem.
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error("Failed to share");
    }
  };

  const save = () => {
    if (!file) return;
    track("save");
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async () => {
    track("copy");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <ShareImage
        ref={prepare}
        achievements={achievements}
        label={achievements.map(({ name }) => name).join(", ")}
        className="mx-auto aspect-4/5 w-full max-w-[min(20rem,calc((100dvh-15rem)*0.8))] overflow-hidden rounded-[14px]"
      />
      {failed && (
        <div role="alert" className="text-muted-foreground text-center text-sm">
          The image couldn’t be made on this browser. You can still share the
          text.
        </div>
      )}
      {hasShareMenu && (
        <Button
          size="lg"
          className="h-12 w-full text-base font-semibold"
          disabled={!file && !failed}
          onClick={share}
        >
          <Share2Icon /> Share
        </Button>
      )}
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-12 flex-1 text-[15px] font-semibold"
          disabled={!file}
          onClick={save}
        >
          <DownloadIcon /> Save image
        </Button>
        <Button
          variant="outline"
          className="h-12 flex-1 text-[15px] font-semibold"
          onClick={copy}
        >
          <CopyIcon /> Copy text
        </Button>
      </div>
    </div>
  );
}

/** Opens a preview of the badge image with ways to share it. */
export function ShareDialog({
  achievements,
  source,
  children,
}: {
  achievements: Achievement[];
  source: ShareSource;
  /** The button that opens it. */
  children: ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          // Share is still waiting for its image, so focus the whole sheet.
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
        className="max-h-dvh overflow-y-auto outline-none max-sm:top-auto max-sm:bottom-0 max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-t-[20px] max-sm:rounded-b-none max-sm:px-4 max-sm:pt-5 sm:max-w-md"
      >
        <DialogHeader className="text-left">
          <DialogTitle className="border-0 pb-0 text-xl font-bold tracking-tight">
            {achievements.length === 1
              ? "Share achievement"
              : "Share achievements"}
          </DialogTitle>
        </DialogHeader>
        <ShareSheet achievements={achievements} source={source} />
      </DialogContent>
    </Dialog>
  );
}
