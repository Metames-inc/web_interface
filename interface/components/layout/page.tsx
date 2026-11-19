import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function Page({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <div className={cn("mx-auto flex w-full flex-col gap-6 px-4 py-6 md:px-6", wide ? "max-w-7xl" : "max-w-6xl", className)}>{children}</div>;
}

export function PageHeader({ title, description, actions, meta }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-24 font-semibold text-text-primary text-balance">{title}</h1>
        {description && <p className="max-w-2xl text-14 text-text-secondary">{description}</p>}
        {meta && <div className="mt-1 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
