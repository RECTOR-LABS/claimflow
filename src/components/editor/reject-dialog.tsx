"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { STATUS_VALUES, statusMessage, type Status } from "@/lib/status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { editorFetch } from "@/components/editor/client-api";

// The editor's reject control (SPEC-FE §6, §11.2, plan Task 33): a reason
// code is REQUIRED, and the options are the closed §9.2 enum — VERIFIED
// excluded, because it is the success state, not a way a claim falls short.
// Every option carries its gallery voice so the editor rejects with the
// reason's meaning visible, never an opaque code. The rejection is audited
// server-side; the dialog closes only on success.

/** The §9.2 values a rejection may carry, in enum order. */
const REJECT_REASONS = STATUS_VALUES.filter((value) => value !== "VERIFIED");

type RejectResponse = { ok: true; claimId: string; reason: Status };

export function RejectDialog({
  claimId,
  onRejected,
  className,
}: {
  claimId: string;
  onRejected?: (reason: Status) => void;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Status | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const submit = () => {
    if (reason === null) return;
    setStatus(null);
    const rejecting = editorFetch<RejectResponse>(
      `/api/editor/claims/${encodeURIComponent(claimId)}/reject`,
      { method: "POST", body: JSON.stringify({ reason }) },
    );
    toast.promise(rejecting, {
      loading: "Recording rejection…",
      success: `Rejected with ${reason} — the decision lives in the audit log.`,
      error: (error: Error) => error.message,
    });
    rejecting
      .then(({ reason: applied }) => {
        setStatus(`Rejected with ${applied}.`);
        onRejected?.(applied);
        setOpen(false);
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason(null);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          data-testid="reject-trigger"
          className={className}
        >
          Reject
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reject claim {claimId}</DialogTitle>
          <DialogDescription>
            A rejection requires a reason code from the §9.2 status taxonomy.
            The decision is audited; a rejected claim stays approvable.
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={reason ?? ""}
          onValueChange={(value) => setReason(value as Status)}
          aria-label="Rejection reason code"
          data-testid="reject-reasons"
          className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-border-subtle p-2"
        >
          {REJECT_REASONS.map((value) => (
            <Label
              key={value}
              className="flex cursor-pointer items-start gap-2 rounded-md p-2 font-normal transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
            >
              <RadioGroupItem
                value={value}
                aria-label={`Reason ${value}`}
                className="mt-0.5"
              />
              <span className="min-w-0">
                <span className="block text-sm text-foreground">{value}</span>
                <span className="block text-xs text-foreground-subtle">
                  {statusMessage(value)}
                </span>
              </span>
            </Label>
          ))}
        </RadioGroup>
        <DialogFooter className="items-center gap-3 sm:justify-between">
          <p
            aria-live="polite"
            data-testid="reject-status"
            className="text-sm text-foreground-subtle"
          >
            {status}
          </p>
          <Button
            type="button"
            variant="destructive"
            disabled={reason === null}
            onClick={submit}
          >
            Reject claim
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
