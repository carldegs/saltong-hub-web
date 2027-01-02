"use client";

import { LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyProfileLink({
  username,
  label,
  className,
}: {
  username: string;
  label: string;
  className?: string;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/u/${username}`
      );
      toast.success("Link copied");
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <Button variant="outline" className={className} onClick={copy}>
      <LinkIcon />
      {label}
    </Button>
  );
}
