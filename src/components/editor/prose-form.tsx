"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { editorFetch } from "@/components/editor/client-api";

// The editor's edition-approval controls (SPEC-FE §6, plan Task 33): the
// prose field is the ONLY editable surface — the tool-generated note seeds
// it and the editor approves rendered prose, never authors numbers — while
// every computed field stays server-owned (double immutability: rejected
// by PATCH /prose server-side, disabled here). Both actions speak through
// sonner `toast.promise` and an inline aria-live status, because a saved
// state must be readable, not merely toasted.

type EditionApiResponse = {
  edition: { canonicalUrl: string | null };
};

export function ProseForm({
  week,
  initialProse,
  className,
}: {
  week: string;
  initialProse: string;
  className?: string;
}) {
  const router = useRouter();
  const [prose, setProse] = useState(initialProse);
  const [status, setStatus] = useState<string | null>(null);

  const save = () => {
    setStatus(null);
    const saving = editorFetch<EditionApiResponse>(
      `/api/editor/editions/${encodeURIComponent(week)}/prose`,
      { method: "PATCH", body: JSON.stringify({ bodyMarkdown: prose }) },
    );
    toast.promise(saving, {
      loading: "Saving prose…",
      success: "Prose saved.",
      error: (error: Error) => error.message,
    });
    saving
      .then(() => {
        setStatus(
          "Prose saved. The computed fields stay server-owned and read-only.",
        );
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <section
      data-testid="prose-form"
      aria-label="Edition prose"
      className={className}
    >
      <Field>
        <FieldLabel htmlFor="cf-edition-prose">Edition prose</FieldLabel>
        <FieldDescription>
          The prose field is the only editable surface. The week&apos;s
          computed values arrive final from the pipeline; the editor approves
          the rendered note, never authors numbers.
        </FieldDescription>
        <Textarea
          id="cf-edition-prose"
          data-testid="edition-prose-input"
          value={prose}
          onChange={(event) => setProse(event.target.value)}
          rows={16}
          className="max-w-prose font-mono text-xs"
        />
      </Field>
      <div className="mt-3 flex items-center gap-3">
        <Button type="button" onClick={save}>
          Save prose
        </Button>
        <p aria-live="polite" data-testid="prose-status" className="text-sm text-foreground-subtle">
          {status}
        </p>
      </div>
    </section>
  );
}

export function EditionApprove({
  week,
  publishedAt,
  canonicalUrl,
  className,
}: {
  week: string;
  publishedAt: string | null;
  canonicalUrl: string | null;
  className?: string;
}) {
  const router = useRouter();
  const [surfacedUrl, setSurfacedUrl] = useState<string | null>(canonicalUrl);
  const [published, setPublished] = useState(publishedAt !== null);
  const [status, setStatus] = useState<string | null>(null);

  const approve = () => {
    setStatus(null);
    const approving = editorFetch<EditionApiResponse>(
      `/api/editor/editions/${encodeURIComponent(week)}/approve`,
      { method: "POST" },
    );
    toast.promise(approving, {
      loading: "Approving edition…",
      success: "Edition published.",
      error: (error: Error) => error.message,
    });
    approving
      .then(({ edition }) => {
        setSurfacedUrl(edition.canonicalUrl);
        setPublished(true);
        setStatus("Edition published; the record is immutable from here.");
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <section
      data-testid="edition-approve"
      aria-label="Edition approval"
      className={className}
    >
      <h2 className="font-display text-base text-foreground-emphasis">
        Edition approval
      </h2>
      <p className="mt-1 max-w-prose text-sm text-foreground-subtle">
        {published
          ? "This edition is published; a published edition is immutable."
          : "Approving stamps reviewedBy, reviewedAt, publishedAt, and the canonical URL. The action is audited and irreversible."}
      </p>
      <div className="mt-3">
        {published ? (
          <p data-testid="edition-published" className="text-sm text-foreground">
            Published; canonical URL{" "}
            {surfacedUrl !== null ? (
              <span className="tabular-nums">{surfacedUrl}</span>
            ) : null}
          </p>
        ) : (
          <Button type="button" onClick={approve}>
            Approve and publish
          </Button>
        )}
      </div>
      <p aria-live="polite" data-testid="approve-status" className="mt-2 text-sm text-foreground-subtle">
        {status}
        {!published && surfacedUrl !== null ? (
          <span className="block tabular-nums">{surfacedUrl}</span>
        ) : null}
      </p>
    </section>
  );
}
