"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { editorFetch } from "@/components/editor/client-api";
// The rubric contract comes from the pure leaf: a client component must
// never reach src/lib/editor/port.ts, whose runtime imports bind the db.
import { ORIGINALITY_RUBRIC } from "@/lib/editor/rubric";

// The originality rubric (SPEC-FE §6, §11.2, plan Task 33): five questions
// × RadioGroup 0–2, a live total, and a publish control gated exactly like
// the server — disabled under 8/10, with any zero answer, or while
// questions are unanswered. The claimed total is presented for the editor;
// the server recomputes it from the answers and never trusts the body.
// The live total is the editor-validation aria-live surface (SPEC-FE §8).

/** The five editorial questions, in score order. Server stores answers only. */
const QUESTIONS = [
  "Does the note investigate a measured dislocation: a path difference against a frozen cohort, rather than a hint that prices converge?",
  "Is every number and timestamp in the prose a computed value the pipeline served, with nothing authored, rounded, or smoothed by hand?",
  "Does the week's failure path read as rigor: each member's rejection named with its exact datum and visible thresholds?",
  "Does the copy hold the editorial vocabulary (dislocation, divergence, path difference) with no prohibited predictive terms?",
  "Could an independent reader recompute the headline values from the evidence bundle and reproduce this note's numbers exactly?",
] as const;

const SCORES = [0, 1, 2] as const;
type Answer = "0" | "1" | "2";

type ApproveResponse = {
  publication: { id: string };
  originality: { claimId: string; answers: number[]; total: number };
};

export function OriginalityRubric({
  claimId,
  onApproved,
  className,
}: {
  claimId: string;
  onApproved?: (publication: ApproveResponse["publication"]) => void;
  className?: string;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<(Answer | null)[]>(() =>
    QUESTIONS.map(() => null),
  );
  const [status, setStatus] = useState<string | null>(null);

  const answered = answers.every((answer) => answer !== null);
  const total = answers.reduce<number>(
    (sum, answer) => sum + (answer === null ? 0 : Number(answer)),
    0,
  );
  const hasZero = answers.some((answer) => answer === "0");
  // The server's gate, mirrored: total ≥ 8/10, no zero answer, all answered.
  const gateOpen = answered && total >= ORIGINALITY_RUBRIC.publishMinTotal && !hasZero;

  const publish = () => {
    setStatus(null);
    const numericAnswers = answers.map((answer) => Number(answer));
    const approving = editorFetch<ApproveResponse>(
      `/api/editor/claims/${encodeURIComponent(claimId)}/approve`,
      {
        method: "POST",
        body: JSON.stringify({ answers: numericAnswers }),
      },
    );
    toast.promise(approving, {
      loading: "Publishing claim…",
      success: ({ originality }: ApproveResponse) =>
        `Published with originality ${originality.total}/${QUESTIONS.length * ORIGINALITY_RUBRIC.scale.max}.`,
      error: (error: Error) => error.message,
    });
    approving
      .then(({ publication }) => {
        setStatus("Published; the evidence bundle and embed follow the publication.");
        onApproved?.(publication);
        router.refresh();
      })
      .catch((error: Error) => setStatus(error.message));
  };

  return (
    <section
      data-testid="originality-rubric"
      aria-label="Originality rubric"
      className={className}
    >
      <h2 className="font-display text-base text-foreground-emphasis">
        Originality rubric
      </h2>
      <p
        aria-live="polite"
        data-testid="rubric-total"
        className="mt-1 text-sm text-foreground-subtle"
      >
        Total {total}/{QUESTIONS.length * ORIGINALITY_RUBRIC.scale.max};
        publish needs at least {ORIGINALITY_RUBRIC.publishMinTotal}/
        {QUESTIONS.length * ORIGINALITY_RUBRIC.scale.max} with no zero answer.
      </p>
      <ol className="mt-3 space-y-4">
        {QUESTIONS.map((question, index) => (
          <li key={question}>
            <p
              id={`cf-rubric-q-${index + 1}`}
              className="max-w-prose text-sm text-foreground"
            >
              {index + 1}. {question}
            </p>
            <RadioGroup
              aria-labelledby={`cf-rubric-q-${index + 1}`}
              onValueChange={(value) =>
                setAnswers((previous) =>
                  previous.map((answer, answerIndex) =>
                    answerIndex === index ? (value as Answer) : answer,
                  ),
                )
              }
              className="mt-2 flex flex-wrap gap-2"
            >
              {SCORES.map((score) => (
                <Label
                  key={score}
                  className="flex cursor-pointer items-center gap-2 rounded-md border border-border-subtle px-3 py-1.5 text-sm font-normal transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 has-[:data-checked=true]:border-border-emphasis has-[:data-checked=true]:bg-muted"
                >
                  <RadioGroupItem
                    value={String(score)}
                    aria-label={`Question ${index + 1}: score ${score}`}
                  />
                  <span className="tabular-nums text-foreground">{score}</span>
                  <span className="sr-only">
                    {score === 0 ? "not met" : score === 1 ? "partially met" : "fully met"}
                  </span>
                </Label>
              ))}
            </RadioGroup>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex items-center gap-3">
        <Button type="button" disabled={!gateOpen} data-testid="publish-claim" onClick={publish}>
          Publish claim
        </Button>
        <p
          aria-live="polite"
          data-testid="rubric-status"
          className="text-sm text-foreground-subtle"
        >
          {status}
        </p>
      </div>
    </section>
  );
}
