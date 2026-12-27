import { splitMoneyParts } from "@utils/format";
import { cn } from "cn";
import { ImageIcon, type LucideIcon } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-2xl font-bold tracking-tighter", className)}>
      aparta
    </span>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight break-words">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-muted-foreground">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex max-w-full flex-wrap gap-2">{children}</div>
      )}
    </header>
  );
}

export function SectionTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn("text-lg font-bold tracking-tight", className)}
      {...props}
    />
  );
}

export function MoneyAmount({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const { whole, fraction } = splitMoneyParts(value);
  return (
    <span className={cn("font-bold tracking-tight tabular-nums", className)}>
      {whole}
      <span className="opacity-50">{fraction}</span>
    </span>
  );
}

export function ProgressBar({
  ratio,
  label = "Avance del pago",
  className,
}: {
  ratio: number;
  label?: string;
  className?: string;
}) {
  return (
    <Progress
      aria-label={label}
      value={Math.round(ratio * 100)}
      className={cn(
        ratio >= 1 && "[&>[data-slot=progress-indicator]]:bg-success",
        className,
      )}
    />
  );
}

export function ProductThumb({
  src,
  className,
}: {
  src?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const shape = cn("shrink-0 rounded-lg bg-muted", className ?? "size-11");
  if (!src || failed === src)
    return (
      <span
        className={cn("grid place-items-center text-muted-foreground", shape)}
        aria-hidden
      >
        <ImageIcon size={18} />
      </span>
    );
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(src)}
      className={cn("object-cover", shape)}
    />
  );
}

export function EmptyState({
  title,
  body,
  icon: Icon,
  children,
}: {
  title: string;
  body?: string;
  icon?: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <Empty>
      <EmptyHeader>
        {Icon && (
          <EmptyMedia variant="icon">
            <Icon aria-hidden />
          </EmptyMedia>
        )}
        <EmptyTitle role="heading" aria-level={2}>
          {title}
        </EmptyTitle>
        {body && <EmptyDescription>{body}</EmptyDescription>}
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}

export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t py-3 text-[0.9375rem] first:border-t-0 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words tabular-nums">
        {children}
      </dd>
    </div>
  );
}
