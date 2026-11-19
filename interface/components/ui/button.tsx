"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Tooltip } from "./tooltip";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium transition-state select-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-accent-fill text-accent-on hover:bg-accent",
        secondary: "border border-border-strong bg-surface-raised text-text-primary hover:bg-surface-hover",
        ghost: "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
        destructive: "border border-negative bg-transparent text-negative hover:bg-surface-hover",
        link: "h-auto px-0 text-accent-text underline-offset-4 hover:underline",
      },
      size: {
        md: "h-(--control-h) px-3 text-14",
        sm: "h-(--control-h-sm) px-2 text-13",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, loading = false, disabled, children, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...(!asChild ? { type: type ?? "button" } : {})}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" strokeWidth={1.5} aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, "children" | "aria-label"> {
  /** Required accessible name; also shown as a tooltip. */
  label: string;
  icon: ReactNode;
  showTooltip?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, className, variant = "ghost", size = "md", showTooltip = true, ...props },
  ref,
) {
  const btn = (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      aria-label={label}
      className={cn(size === "sm" ? "w-(--control-h-sm) px-0" : "w-(--control-h) px-0", className)}
      {...props}
    >
      {icon}
    </Button>
  );
  return showTooltip ? <Tooltip content={label}>{btn}</Tooltip> : btn;
});
