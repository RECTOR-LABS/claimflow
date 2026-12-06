import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { z } from "zod";

import { CohortResponseSchema, WatchlistResponseSchema } from "@/lib/api/contracts";
import { apiFetch } from "@/lib/api/client";
import { freezeCohort } from "@/lib/cohort/freeze";
import { requireEditor } from "@/lib/session";
import {
  dossierRecord,
  ratifiedDossiers,
  type DossierRecord,
} from "@/lib/editor/dossier-record";
import type { CandidateDossier } from "@/lib/cohort/select";
import { CohortFreeze, type CohortFreezeInput } from "@/components/editor/cohort-freeze";
import { EditorNav } from "@/components/editor/editor-nav";
import { EmptyScreen } from "@/components/states/empty-screen";

// The cohort ratification console (SPEC-FE §6, plan Task 34): per recorded
// member, the frozen cohort's pinned inputs with the cohortHash a freeze
// will pin — recomputed server-side from the stored cohort row plus the
// dossier of record (the target issuer and the coin→issuer mapping live in
// the dossier, not on the stored row). The editor ratifies the freeze,
// never authors a pinned input. A recomputed hash that differs from the
// stored one is named, not hidden: freezing pins a new cohort row
// (additive, §7.1 step 5) and the stored cohort stays untouched.

export const metadata: Metadata = { title: "Cohort ratification · ClaimFlow" };

/** A computed field of the freeze: read-only at the control, server-owned
 * everywhere (PRD §11 — the editor approves, never authors numbers). */
function PinnedField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-foreground-muted">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm tabular-nums text-foreground-emphasis">
        {value}
      </dd>
    </div>
  );
}

function DriftNote({ body }: { body: string }) {
  return (
    <p className="mt-3 max-w-prose rounded-lg border border-border-subtle bg-muted/40 p-3 text-sm text-foreground">
      {body}
    </p>
  );
}

/** One recorded member with its fetched cohort row (null while the
 * discovery job has proposed nothing). */
type MemberCohort = {
  rwaId: string;
  slot: number;
  cohort: z.infer<typeof CohortResponseSchema> | null;
};

/**
 * One recorded member's freeze surface: the stored cohort row, the hash
 * this freeze will pin, and the freeze control — or the designed state
 * when nothing is proposed or the composition cannot be established.
 */
function MemberSection({ member, record, dossiers }: {
  member: MemberCohort;
  record: DossierRecord | null;
  dossiers: CandidateDossier[];
}) {
  const { rwaId, slot, cohort } = member;

  const dossier = dossiers.find((candidate) => candidate.rwaId === rwaId);

  let freezeInput: CohortFreezeInput | null = null;
  let pinnedHash: string | null = null;
  if (cohort !== null && dossier !== undefined && record !== null) {
    const issuerByCoin = new Map(
      dossier.issuers.map((issuer) => [issuer.coinId, issuer.issuerId]),
    );
    const issuerIds = cohort.issuers.flatMap((coinId) => {
      const issuerId = issuerByCoin.get(coinId);
      return issuerId === undefined ? [] : [issuerId];
    });
    if (
      issuerIds.length === cohort.issuers.length &&
      dossier.targetIssuerId !== null
    ) {
      const frozen = freezeCohort({
        canonicalId: rwaId,
        targetIssuerId: dossier.targetIssuerId,
        issuerIds,
        baseHour: cohort.baseHour,
        formulaVersion: cohort.formulaVersion,
      });
      freezeInput = {
        canonicalId: rwaId,
        targetIssuerId: dossier.targetIssuerId,
        issuerIds,
        baseHour: cohort.baseHour,
        issuerTokenIds: cohort.issuers,
        completeBucketCount: cohort.completeBucketCount,
      };
      pinnedHash = frozen.cohortHash;
    }
  }
  const drifted = pinnedHash !== null && cohort !== null && pinnedHash !== cohort.cohortHash;

  return (
    <section data-testid={`cohort-${rwaId}`} className="mt-8 border-t border-border-subtle pt-6">
      <h2 className="font-display text-lg text-foreground-emphasis">
        {slot}. {rwaId}
      </h2>
      {cohort === null ? (
        <div className="mt-4">
          <EmptyScreen
            title="No cohort is proposed yet"
            body="The discovery job proposes this member's cohort in its next window: membership, target, and base hour are pipeline computations the freeze then pins. Freezing before a proposal exists would pin nothing."
          />
        </div>
      ) : freezeInput === null || pinnedHash === null ? (
        <DriftNote body="This member cannot be composed against the dossier of record: its stored membership or target has drifted beyond the recorded dossier. Re-run discovery and re-select before freezing; a freeze is never guessed." />
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
            <PinnedField label="Target issuer" value={freezeInput.targetIssuerId} />
            <PinnedField
              label="Base hour (UTC)"
              value={`${String(freezeInput.baseHour).padStart(2, "0")}:00`}
            />
            <PinnedField label="Formula version" value={cohort.formulaVersion} />
            <PinnedField
              label="Members pinned"
              value={`${freezeInput.issuerIds.length} issuers`}
            />
            <PinnedField
              label="Complete buckets"
              value={String(freezeInput.completeBucketCount)}
            />
          </dl>
          <dl className="mt-4 space-y-2">
            <div>
              <dt className="text-xs text-foreground-muted">Stored cohortHash</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-foreground">
                {cohort.cohortHash}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-foreground-muted">This freeze pins</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-foreground-emphasis">
                {pinnedHash}
              </dd>
            </div>
          </dl>
          {drifted ? (
            <DriftNote body="The pinned inputs differ from the stored cohort: freezing pins a new cohort hash and a new cohort row. The stored cohort stays untouched; persistence bound to its hash is history, never rewritten." />
          ) : (
            <p className="mt-3 max-w-prose text-sm text-foreground-subtle">
              The stored cohort already carries this hash; freezing re-records
              the freeze unchanged.
            </p>
          )}
          <CohortFreeze input={freezeInput} className="mt-4" />
        </>
      )}
    </section>
  );
}

export default async function EditorCohortPage() {
  const session = await requireEditor();
  if (session === null) {
    redirect("/editor/login");
  }

  const rows = await apiFetch("/api/watchlist", WatchlistResponseSchema)
    .then((response) => response.rows)
    .catch(() => null);

  if (rows === null || rows.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Cohort ratification
        </h1>
        <div className="mt-6">
          <EmptyScreen
            title="No watchlist recorded"
            body="A cohort freeze pins one recorded member's cohort. Ratify the watchlist first: there is nothing to freeze while no members are recorded."
            cta={
              <Link
                href="/editor/watchlist"
                className="rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-foreground transition-colors hover:border-border-emphasis hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                To the watchlist ratification
              </Link>
            }
          />
        </div>
        <EditorNav current="/editor/cohort" />
      </main>
    );
  }

  const record = dossierRecord();
  const dossiers = ratifiedDossiers();
  const ordered = [...rows].sort((a, b) => a.slot - b.slot);
  const members: MemberCohort[] = await Promise.all(
    ordered.map(async (row) => ({
      rwaId: row.rwaId,
      slot: row.slot,
      cohort: await apiFetch(
        `/api/rwas/${encodeURIComponent(row.rwaId)}/cohort`,
        CohortResponseSchema,
      ).catch(() => null),
    })),
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-sm text-foreground-subtle">Editor</p>
        <h1 className="font-display text-2xl text-foreground-emphasis">
          Cohort ratification
        </h1>
        <p className="mt-2 max-w-prose text-sm text-foreground-subtle">
          Per recorded member: the frozen cohort&apos;s pinned inputs and the
          cohortHash a freeze will pin. The hash covers membership, the target
          token, the base hour, and the formula version: nothing else, never
          the wall clock.
        </p>
      </header>

      {members.map((member) => (
        <MemberSection
          key={member.rwaId}
          member={member}
          record={record}
          dossiers={dossiers}
        />
      ))}

      <EditorNav current="/editor/cohort" />
    </main>
  );
}
