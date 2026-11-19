import { AlertTriangle, CircleSlash, Clock, Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

function Frame({ icon, title, body, action, className, role }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string; role?: "alert" | "status" }) {
  return (
    <div
      {...(role ? { role } : {})}
      className={cn("flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border-strong px-6 py-10 text-center", className)}
    >
      <span className="text-text-muted [&_svg]:size-5" aria-hidden>
        {icon}
      </span>
      <p className="text-14 font-medium text-text-primary">{title}</p>
      {body && <div className="max-w-sm text-13 text-text-secondary">{body}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function EmptyState({ title = t.states.emptyTitle, body, action, className }: { title?: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return <Frame icon={<Inbox strokeWidth={1.5} />} title={title} body={body} action={action} {...(className ? { className } : {})} />;
}

export function ErrorState({
  title = t.states.errorTitle,
  body = t.states.errorBody,
  onRetry,
  className,
}: {
  title?: string;
  body?: ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Frame
      role="alert"
      icon={<AlertTriangle strokeWidth={1.5} />}
      title={title}
      body={body}
      action={onRetry && <Button onClick={onRetry}>{t.actions.retry}</Button>}
      {...(className ? { className } : {})}
    />
  );
}

/** "Insufficient evidence" is a first-class outcome, not an error (brief 6.1). */
export function InsufficientEvidenceState({ body, className }: { body?: ReactNode; className?: string }) {
  return (
    <Frame
      role="status"
      icon={<CircleSlash strokeWidth={1.5} />}
      title="Insufficient evidence"
      body={body ?? "The available data does not support a reliable answer. Nothing has been inferred."}
      {...(className ? { className } : {})}
    />
  );
}

export function StaleBanner({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={cn("flex items-start gap-2 rounded-sm border border-warning px-3 py-2 text-13 text-text-primary", className)}>
      <Clock className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.5} aria-hidden />
      <div>
        <span className="font-medium text-warning">Stale data. </span>
        {children}
      </div>
    </div>
  );
}
