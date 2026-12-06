import { z } from "zod";
import { rankCandidates, type CandidateDossier } from "@/lib/cohort/select";
import dossierEvidence from "../../../evidence/day-1/g3-dossier.json";
import ratifiedEvidence from "../../../evidence/day-1/g3-ratified.json";

// The dossier of record (SPEC-BE §3.4 step 5, gate G3): the committed
// Day-1 ranking the ratified K = 3 watchlist is recorded against
// (`evidence/day-1/g3-dossier.json` + `g3-ratified.json`). The editor
// console re-presents exactly this artifact — the ranking RECTOR ratified —
// and re-records it in-app through `POST /api/editor/watchlist/ratify`;
// upstream data belongs to the cron pipeline, never to an editor page
// render. Both files are validated on first read; a malformed record fails
// closed to the console's designed unavailable state, never to partial data.

const DossierIssuerSchema = z.object({
  issuerId: z.string(),
  name: z.string(),
  coinId: z.string(),
  solanaAddress: z.string().nullable(),
  qualifiedVolumeUsd: z.number(),
  floorsPassed: z.boolean(),
});

const CandidateDossierSchema = z.object({
  rwaId: z.string(),
  symbol: z.string(),
  name: z.string(),
  issuerCount: z.number().int(),
  solanaIssuerCount: z.number().int(),
  aggregateQualifiedVolumeUsd: z.number(),
  targetIssuerId: z.string().nullable(),
  eligible: z.boolean(),
  reason: z.string().optional(),
  issuers: z.array(DossierIssuerSchema),
});

const DossierFileSchema = z.object({
  dossiers: z.array(CandidateDossierSchema),
});

export type DossierRecord = {
  ratifiedAt: string;
  ratifier: string;
  dossierHash: string;
  judgePathRwa: string;
  /** The ratified member ids in slot order (1–3). */
  members: [string, string, string];
};

const RatifiedFileSchema = z.object({
  watchlist: z.array(z.string()).length(3),
  judgePathRwa: z.string(),
  ratifiedAt: z.string(),
  dossierHash: z.string(),
  ratifier: z.string(),
});

interface RecordCache {
  record: DossierRecord | null;
  dossiers: CandidateDossier[];
}

let cache: RecordCache | undefined;

function loadRecord(): RecordCache {
  if (cache !== undefined) return cache;
  const ratified = RatifiedFileSchema.safeParse(ratifiedEvidence);
  const file = DossierFileSchema.safeParse(dossierEvidence);
  if (!ratified.success || !file.success) {
    cache = { record: null, dossiers: [] };
    return cache;
  }
  const byId = new Map(file.data.dossiers.map((d) => [d.rwaId, d]));
  const members = ratified.data.watchlist as [string, string, string];
  const ratifiedDossiers = members.flatMap((rwaId) => {
    const dossier = byId.get(rwaId);
    return dossier === undefined ? [] : [dossier];
  });
  cache = {
    record: {
      ratifiedAt: ratified.data.ratifiedAt,
      ratifier: ratified.data.ratifier,
      dossierHash: ratified.data.dossierHash,
      judgePathRwa: ratified.data.judgePathRwa,
      members,
    },
    // The console shows the §3.4 ranking: eligible first, then aggregate
    // qualified volume descending, ties by rwaId ascending.
    dossiers: rankCandidates(ratifiedDossiers),
  };
  return cache;
}

/** The ratified-watchlist record of ratification, or null when the
 * committed evidence fails its contract (the console renders the designed
 * unavailable state — never a partial citation). */
export function dossierRecord(): DossierRecord | null {
  return loadRecord().record;
}

/** The ratified members' dossiers of record, in §3.4 rank order. Empty when
 * the record is unavailable or names a member the dossier file does not
 * carry — a member without a dossier cannot be ratified. */
export function ratifiedDossiers(): CandidateDossier[] {
  return loadRecord().dossiers;
}
