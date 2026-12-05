import type { ReactNode } from "react";

export function PageIntro({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-b border-line">
      <div className="shell pt-16 pb-12 sm:pt-20">
        <h1 className="max-w-[20ch] text-4xl font-extrabold tracking-[-0.025em] sm:text-5xl">{title}</h1>
        {children ? <div className="mt-5 max-w-[60ch] text-lg text-ink-2">{children}</div> : null}
      </div>
    </div>
  );
}

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: [string, string][];
}) {
  return (
    <div>
      <PageIntro title={title}>
        <p>Last updated {updated}.</p>
      </PageIntro>
      <div className="shell grid gap-10 py-14 lg:grid-cols-[14rem_1fr]">
        <nav className="hidden lg:block" aria-label="Sections">
          <ol className="sticky top-24 space-y-2 text-sm">
            {sections.map(([t], i) => (
              <li key={t}>
                <a href={`#s${i}`} className="text-ink-2 hover:text-ink">
                  {i + 1}. {t}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-[65ch] space-y-10">
          {sections.map(([t, body], i) => (
            <section key={t} id={`s${i}`} className="scroll-mt-24">
              <h2 className="text-xl font-bold">
                {i + 1}. {t}
              </h2>
              <p className="mt-3 leading-relaxed text-ink-2">{body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
