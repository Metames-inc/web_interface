import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SimulationBadge } from "@/components/domain/tags";
import { t } from "@/lib/i18n";

/** PHASE 1 placeholder. The Assistant home replaces this page in Phase 2. */
export default function Home() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-4 py-16">
      <div className="flex items-center justify-between">
        <Logo />
        <SimulationBadge />
      </div>
      <h1 className="text-32 font-semibold text-text-primary">{t.app.tagline}</h1>
      <p className="text-16 text-text-secondary">
        One AI interface for global assets. This build contains Phase 1: the design system, data layer and formatting
        foundations. The Assistant and the product screens arrive in Phases 2 to 4.
      </p>
      <div>
        <Link
          href="/design-system"
          className="inline-flex h-(--control-h) items-center rounded-sm bg-accent-fill px-3 text-14 font-medium text-accent-on hover:bg-accent"
        >
          Open the design system
        </Link>
      </div>
      <p className="text-12 text-text-muted">All data is fictional sample data. Execution is simulated.</p>
    </main>
  );
}
