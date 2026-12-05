import { CircleDashed } from "lucide-react";

// The one EmptyScreen pattern (SPEC-UIUX §11.5, cal.com-derived): a dashed
// `border-border-subtle` card, an emphasis-circle icon chip, a display-face headline
// and a single CTA — used on every list surface, never a bare blank.

export function EmptyScreen({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-dashed border-border-subtle bg-muted/30 p-8 text-center">
      <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-emphasis text-foreground-emphasis">
        <CircleDashed className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-3 font-display text-2xl text-foreground-emphasis">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-foreground-subtle">{body}</p>
      {cta ? <div className="mt-4 flex justify-center">{cta}</div> : null}
    </section>
  );
}
