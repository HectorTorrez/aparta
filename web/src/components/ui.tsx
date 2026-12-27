import { createLink } from "@tanstack/react-router";
import { splitMoneyParts } from "@utils/format";
import { ImageIcon } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";

export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(" ");

const VARIANTS = {
  primary: "bg-solid text-on-solid hover:opacity-85",
  secondary: "bg-wash text-ink hover:bg-line",
  inverse: "bg-white text-[#17171a] hover:bg-white/85",
  quiet: "text-ink hover:bg-wash",
  danger: "text-bad hover:bg-bad-soft",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

const buttonClass = (variant: ButtonVariant, className?: string) =>
  cx(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition-[background-color,opacity,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
    VARIANTS[variant],
    className,
  );

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button type={type} className={buttonClass(variant, className)} {...props} />
  );
}

function ButtonAnchor({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"a"> & { variant?: ButtonVariant }) {
  return <a className={buttonClass(variant, className)} {...props} />;
}

export const ButtonLink = createLink(ButtonAnchor);

export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cx("rounded-2xl bg-surface p-5 sm:p-6", className)}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  children,
}: {
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 text-3xl font-bold tracking-tight break-words">
        {title}
      </h1>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-lg font-bold tracking-tight">{children}</h2>;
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
    <span className={cx("font-bold tracking-tight tabular-nums", className)}>
      {whole}
      <span className="opacity-50">{fraction}</span>
    </span>
  );
}

export function ProgressBar({
  ratio,
  className,
}: {
  ratio: number;
  className?: string;
}) {
  return (
    <div className={cx("h-1.5 overflow-hidden rounded-full bg-wash", className)}>
      <div
        className="h-full origin-left rounded-full bg-current transition-transform duration-500"
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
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
  const shape = cx("shrink-0 bg-wash", className ?? "size-11 rounded-xl");
  if (!src || failed === src)
    return (
      <span
        className={cx("grid place-items-center text-ink-muted", shape)}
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
      className={cx("object-cover", shape)}
    />
  );
}

export function EmptyState({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <Card className="grid justify-items-center gap-3 py-14 text-center">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {body && <p className="max-w-sm text-ink-soft">{body}</p>}
      {children && <div className="mt-2">{children}</div>}
    </Card>
  );
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  labels,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: Record<T, string>;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-wash p-1"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cx(
            "min-h-9 grow rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors",
            option === value
              ? "bg-surface text-ink shadow-xs"
              : "text-ink-soft hover:text-ink",
          )}
        >
          {labels?.[option] ?? option}
        </button>
      ))}
    </div>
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
    <div className="flex items-baseline justify-between gap-4 border-t border-line py-3 first:border-t-0">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words tabular-nums">
        {children}
      </dd>
    </div>
  );
}
