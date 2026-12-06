import { marked } from "marked";
import DOMPurify from "dompurify";
import { JSDOM } from "jsdom";

// Edition prose rendering (SPEC-BE §14, plan Task 33): the note markdown is
// parsed with `marked` and sanitized with `dompurify` server-side, once per
// string, before the page ever touches `dangerouslySetInnerHTML`. The
// sanitizer needs a DOM; Node has none, so a jsdom window is built lazily
// and reused — the module owns it, callers only see sanitized HTML. In the
// vitest jsdom environment the same explicit window keeps behavior
// identical to production.

let jsdom: JSDOM | null = null;

/**
 * Parse the edition's Markdown to HTML and sanitize it. The prose module's
 * output is the only sanctioned input — template-only, every link and code
 * span pinned — and the sanitizer is the boundary that keeps it that way:
 * scripts, event handlers, and unknown attributes never survive.
 */
export function renderEditionHtml(markdown: string): string {
  if (jsdom === null) {
    jsdom = new JSDOM("");
  }
  const raw = marked.parse(markdown, { async: false });
  return DOMPurify(jsdom.window).sanitize(raw);
}
