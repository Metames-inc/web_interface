import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export const badgeVariants = cva(
  "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 text-12 font-medium [&_svg]:size-3",
  {
    variants: {
      tone: {
        neutral: "border-border-strong text-text-secondary",
        accent: "border-accent text-accent-text",
        positive: "border-positive text-positive",
        negative: "border-negative text-negative",
        warning: "border-warning text-warning",
        info: "border-info text-info",
        simulation: "border-dashed border-simulation text-simulation",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
