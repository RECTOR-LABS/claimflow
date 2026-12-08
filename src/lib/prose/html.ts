import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

// Edition prose rendering (SPEC-BE §14, plan Task 33): the note markdown is
// parsed with `marked` and sanitized with `sanitize-html` server-side, once
// per string, before the page ever touches `dangerouslySetInnerHTML`.
//
// `sanitize-html` is the runtime-safe sanitizer: pure JavaScript over a
// parser, no DOM — the earlier dompurify-over-jsdom pairing needed a window
// object that the Node/edge production runtime does not provide, and the
// /editions/* render path 500'd on it. The policy below keeps the old
// boundary's posture: scripts, event handlers, styles, and unknown
// attributes never survive, and links are pinned to http(s)/mailto. The
// prose module's output is the only sanctioned input — template-only, every
// link and code span pinned — and the sanitizer is the boundary that keeps
// it that way.

const PROSE_POLICY: sanitizeHtml.IOptions = {
  // The markdown surface renders headings, paragraphs, lists, emphasis,
  // links, and code spans — exactly the typography-prose mapping in
  // edition-body.tsx. Everything else is discarded.
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "ul",
    "ol",
    "li",
    "blockquote",
    "a",
    "strong",
    "em",
    "b",
    "i",
    "code",
    "pre",
    "br",
    "hr",
  ],
  allowedAttributes: {
    a: ["href", "name", "target", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  // URL-bearing attributes outside `a` are not in the allowlist above, so
  // `src`/`href` on anything else never survives; this keeps the parser
  // honest about scheme filtering anyway.
  allowedSchemesByTag: { a: ["http", "https", "mailto"] },
  disallowedTagsMode: "discard",
};

/**
 * Parse the edition's Markdown to HTML and sanitize it. Callers only see
 * sanitized HTML.
 */
export function renderEditionHtml(markdown: string): string {
  const raw = marked.parse(markdown, { async: false });
  return sanitizeHtml(raw, PROSE_POLICY);
}
