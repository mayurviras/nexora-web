import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocScroll } from "@/components/marketing/doc-scroll";
import { Wordmark } from "@/components/ui/logo";
import { CONTACT_EMAIL, LEGAL_DOCS } from "@/lib/legal";

export function generateStaticParams() {
  return Object.keys(LEGAL_DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const { doc } = await params;
  const entry = LEGAL_DOCS[doc];
  return { title: entry?.title ?? "Legal" };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const entry = LEGAL_DOCS[doc];
  if (!entry) notFound();

  return (
    <div className="min-h-dvh bg-bg">
      <DocScroll />
      <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Link href="/" aria-label="Nexora home">
            <Wordmark size="sm" />
          </Link>
          <nav className="flex gap-5 text-sm font-semibold text-ink-2">
            <Link href="/legal/guidelines" className={doc === "guidelines" ? "text-ink" : "hover:text-ink"}>Guidelines</Link>
            <Link href="/legal/privacy" className={doc === "privacy" ? "text-ink" : "hover:text-ink"}>Privacy</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-4xl font-extrabold tracking-tight">{entry.title}</h1>
        <p className="mt-2 text-sm text-ink-3">Last updated {entry.updated}</p>
        <div className="mt-10 space-y-8">
          {entry.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-bold">{section.title}</h2>
              <p className="mt-2 leading-relaxed whitespace-pre-line text-ink-2">{section.body}</p>
            </section>
          ))}
        </div>
        <p className="mt-12 border-t border-line pt-6 text-sm text-ink-3">
          Questions? Write to <a className="text-accent-soft underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </main>
    </div>
  );
}
