import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("rounded-md border border-border bg-surface-raised", className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  actions,
  className,
  headingLevel: H = "h2",
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  headingLevel?: "h2" | "h3" | "h4";
}) {
  return (
    <header className={cn("flex items-start justify-between gap-3 px-(--card-p) pt-(--card-p)", className)}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <H className="text-14 font-semibold text-text-primary">{title}</H>
        {description && <p className="text-13 text-text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-(--card-p)", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <footer
      className={cn("flex items-center justify-between gap-3 border-t border-border px-(--card-p) py-2", className)}
      {...props}
    />
  );
}
