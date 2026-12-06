"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { editorFetch } from "@/components/editor/client-api";

// The per-member cohort freeze control (SPEC-FE §6, plan Task 34): posts
// the freeze input the page composed from the stored cohort row and the
// dossier of record. The server recomputes the cohortHash over the pinned
// inputs and ratifies a freeze — a frozen cohort is immutable; a changed
// membership yields a new hash and a new row, never a mutation (§3.4 step
// 7). The hash the freeze will pin is rendered read-only on the page; the
// editor ratifies it, never authors it.

export type CohortFreezeInput = {
  canonicalId: string;
  targetIssuerId: string;
  issuerIds: string[];
  baseHour: number;
  issuerTokenIds: string[];
  completeBucketCount: number;
};

type FreezeResponse = {
  cohort: { cohortHash: string };
  frozen: boolean;
};

export function CohortFreeze({
  input,
  className,
}: {
  input: CohortFreezeInput;
  className?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);

  const freeze = () => {
    setStatus(null);
    const freezing = editorFetch<FreezeResponse>(
      "/api/editor/cohort/ratify",
      { method: "POST", body: JSON.stringify(input) },
    );
    toast.promise(freezing, {
      loading: "Freezing cohort…",
      success: "Cohort freeze recorded.",
      error: (error: Error) => error.message,
    });
    freezing
      .then(({ cohort, frozen }) => {
        setStatus(
          frozen
            ? `Frozen: ${cohort.cohortHash} is pinned; persistence on this hash starts from zero.`
            : `Recorded: the stored cohort already carries ${cohort.cohortHash}; the freeze re-records it unchanged.`,
        );
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <div className={className}>
      <Button type="button" data-testid="freeze-cohort" onClick={freeze}>
        Freeze cohort
      </Button>
      <p
        aria-live="polite"
        data-testid="freeze-status"
        className="mt-3 text-sm text-foreground-subtle"
      >
        {status}
      </p>
    </div>
  );
}
