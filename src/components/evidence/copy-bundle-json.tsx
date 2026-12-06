"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";

// The copy island (SPEC-FE §1.3): the bundle JSON's canonical bytes —
// sorted keys, no whitespace, exactly the hash input §12 describes — onto
// the clipboard through the async Clipboard API. Never
// `document.execCommand`; the copied state is announced on the button
// itself.

export function CopyBundleJsonButton({
  json,
  className,
}: {
  json: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-testid="copy-bundle-json"
      className={className}
      onClick={() => {
        navigator.clipboard
          .writeText(json)
          .then(() => setCopied(true))
          .catch(() => setCopied(false));
      }}
    >
      {copied ? (
        <Check aria-hidden="true" data-icon="inline-start" />
      ) : (
        <Copy aria-hidden="true" data-icon="inline-start" />
      )}
      {copied ? "Copied canonical JSON" : "Copy canonical JSON"}
    </Button>
  );
}
