import { ImageResponse } from "next/og";

/**
 * og-image route (reader-first plan Task 10): a live satori composition on
 * the locked register (design.md, 2026-12-09) — near-black field, one glass
 * panel, the differentiation headline in the display weight, the accent
 * glow on the status chip.
 *
 * Colors are pinned hex equivalents of the dark-theme oklch token values:
 * rasterization has no CSS-var context (and satori has no oklch parser), so
 * each pin is commented with the token it mirrors — the same discipline the
 * retired `scripts/build-og-image.ts` pins used for the light register.
 *
 * Typography keeps the recorded plan decision: no web-font dependency at
 * the freeze. `next/og` bundles Noto Sans 700 registered as the "sans
 * serif" default, so the system-sans stack resolves to it (weight 700 is
 * the registered default — the display weight) and the og-image reads the
 * register through color/composition, not the Space Grotesk face.
 */

/* Pinned token equivalents (dark theme, styles/tokens.css / design.md §2). */
const T = {
  background: "#0C0E14", // oklch(0.165 0.014 275)
  foregroundEmphasis: "#F7F8FD", // oklch(0.98 0.006 275)
  foregroundMuted: "#7E8086", // oklch(0.60 0.010 275)
  primary: "#3FB1EA", // oklch(0.72 0.13 235)
  primaryEmphasis: "#67CAFF", // oklch(0.80 0.12 235)
  primarySubtleWash: "rgba(16, 50, 67, 0.6)", // oklch(0.30 0.05 235) as a chip wash
  glassBg: "rgba(29, 31, 38, 0.55)", // --glass-bg oklch(0.24 0.014 275 / 0.55)
  glassBorder: "rgba(204, 205, 212, 0.1)", // --glass-border oklch(0.85 0.010 275 / 0.10)
  glassHighlight: "rgba(237, 238, 244, 0.16)", // --glass-highlight oklch(0.95 0.008 275 / 0.16)
  glowAccent:
    "0 0 0 1px rgba(63, 177, 234, 0.3), 0 0 24px rgba(63, 177, 234, 0.22)", // --glow-accent
  glowAccentSoft: "0 0 48px rgba(63, 177, 234, 0.12)", // --glow-accent-soft
  ambientWash: "rgba(63, 177, 234, 0.06)", // --glow-accent-soft field wash, alpha-bounded
} as const;

/* The differentiation sentence (SPEC-UIUX §4 / demo shot list beat 1) and
 * the pinned synthetic-data honesty label from the old generator. */
const HEADLINE =
  "Weekly, evidence-grade divergence research for real-world-asset corridors: one formula, frozen cohorts, every failure named.";
const SYNTHETIC_LABEL =
  "synthetic demonstration data — never observed market data";

/* System sans stack; "sans serif" is next/og's bundled Noto Sans 700. */
const FONT_FAMILY = '"sans serif", system-ui, "Segoe UI", Roboto, sans-serif';

export const alt = `ClaimFlow — ${HEADLINE} (${SYNTHETIC_LABEL}).`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: T.background,
          fontFamily: FONT_FAMILY,
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* ambient accent washes — the glass panel floats over soft light */}
        <div
          style={{
            position: "absolute",
            top: -160,
            left: -140,
            width: 620,
            height: 620,
            borderRadius: 9999,
            backgroundColor: T.ambientWash,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -260,
            right: -180,
            width: 700,
            height: 700,
            borderRadius: 9999,
            backgroundColor: T.ambientWash,
            display: "flex",
          }}
        />

        {/* the one glass panel — cards/panels radius 16 (design.md §4) */}
        <div
          style={{
            position: "relative",
            width: 980,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            borderRadius: 16,
            border: `1px solid ${T.glassBorder}`,
            backgroundColor: T.glassBg,
            boxShadow: T.glowAccentSoft,
            padding: 60,
          }}
        >
          {/* 1px top-edge inner highlight line (--glass-highlight) */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: 1,
              backgroundColor: T.glassHighlight,
              display: "flex",
            }}
          />

          {/* wordmark row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                backgroundColor: T.primary,
                display: "flex",
              }}
            />
            <div
              style={{
                fontSize: 30,
                fontWeight: 700,
                color: T.foregroundEmphasis,
              }}
            >
              ClaimFlow
            </div>
          </div>

          {/* the differentiation headline, display weight */}
          <div
            style={{
              marginTop: 28,
              fontSize: 46,
              fontWeight: 700,
              lineHeight: 1.25,
              color: T.foregroundEmphasis,
            }}
          >
            {HEADLINE}
          </div>

          {/* status chip with the accent glow, plus the honesty label */}
          <div
            style={{
              marginTop: 26,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 16px",
                borderRadius: 6,
                backgroundColor: T.primarySubtleWash,
                boxShadow: T.glowAccent,
              }}
            >
              <div
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 9999,
                  backgroundColor: T.primary,
                  display: "flex",
                }}
              />
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: T.primaryEmphasis,
                }}
              >
                Claim detected
              </div>
            </div>
            <div style={{ fontSize: 16, color: T.foregroundMuted }}>
              {SYNTHETIC_LABEL}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
