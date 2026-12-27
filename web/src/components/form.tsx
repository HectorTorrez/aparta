import {
  COUNTRY_CODES,
  composeInternationalPhone,
  formatLocalPhone,
  sanitizeLocalDigits,
  splitInternationalPhone,
} from "@utils/phone";
import { hasFieldErrors } from "@domain/validation";
import {
  createFormHook,
  createFormHookContexts,
  revalidateLogic,
} from "@tanstack/react-form";
import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Button, cx } from "./ui";

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

const inputClass =
  "h-11 min-w-0 rounded-xl border bg-surface px-3.5 text-base placeholder:text-ink-muted";

const borderClass = (invalid: boolean) =>
  invalid ? "border-bad" : "border-control";

export const fieldErrors = (errors: Record<string, string | undefined>) =>
  hasFieldErrors(errors) ? { fields: errors } : undefined;

export const revalidateAfterSubmit = revalidateLogic();

export function FieldFrame({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && (
          <span className="font-normal text-ink-soft"> (opcional)</span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="text-sm text-bad">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="text-sm text-ink-soft">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function useTextField() {
  const field = useFieldContext<string>();
  const id = useId();
  const [error] = field.state.meta.errors as (string | undefined)[];
  return { field, id, error };
}

type TextFieldProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  clean?: (value: string) => string;
};

export function TextField({
  label,
  optional,
  hint,
  clean = (value) => value,
  ...props
}: TextFieldProps) {
  const { field, id, error } = useTextField();
  return (
    <FieldFrame id={id} label={label} optional={optional} hint={hint} error={error}>
      <input
        id={id}
        name={field.name}
        value={field.state.value}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(clean(event.target.value))}
        className={cx(inputClass, "w-full", borderClass(Boolean(error)))}
        {...props}
      />
    </FieldFrame>
  );
}

export function PasswordField({ label, ...props }: TextFieldProps) {
  const { field, id, error } = useTextField();
  const [visible, setVisible] = useState(false);
  return (
    <FieldFrame id={id} label={label} error={error}>
      <div className="relative">
        <input
          id={id}
          name={field.name}
          type={visible ? "text" : "password"}
          value={field.state.value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-note` : undefined}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
          className={cx(inputClass, "w-full pr-12", borderClass(Boolean(error)))}
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setVisible((current) => !current)}
          className="absolute top-0 right-0 grid size-11 place-items-center rounded-xl text-ink-soft hover:text-ink"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </FieldFrame>
  );
}

export function PhoneField({ label, optional }: TextFieldProps) {
  const { field, id, error } = useTextField();
  const { value } = field.state;
  const [chosenCode, setChosenCode] = useState(
    () => splitInternationalPhone(value).dialCode,
  );
  const dialCode =
    value && !value.startsWith(`+${chosenCode}`)
      ? splitInternationalPhone(value).dialCode
      : chosenCode;
  const country = COUNTRY_CODES.find((item) => item.dialCode === dialCode);
  const local = value.replace(/\D/g, "").slice(dialCode.length);
  const change = (nextDial: string, digits: string) =>
    field.handleChange(
      composeInternationalPhone(nextDial, sanitizeLocalDigits(digits, nextDial)),
    );
  return (
    <FieldFrame id={id} label={label} optional={optional} error={error}>
      <div className="flex gap-2">
        <select
          aria-label="Código de país"
          value={dialCode}
          onChange={(event) => {
            setChosenCode(event.target.value);
            change(event.target.value, local);
          }}
          className={cx(inputClass, "w-32 shrink-0", borderClass(false))}
        >
          {!country && <option value={dialCode}>+{dialCode}</option>}
          {COUNTRY_CODES.map((item) => (
            <option key={item.code} value={item.dialCode}>
              {item.code} +{item.dialCode}
            </option>
          ))}
        </select>
        <input
          id={id}
          name={field.name}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={formatLocalPhone(local, dialCode)}
          placeholder={country?.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-note` : undefined}
          onBlur={field.handleBlur}
          onChange={(event) => change(dialCode, event.target.value)}
          className={cx(inputClass, "w-full", borderClass(Boolean(error)))}
        />
      </div>
    </FieldFrame>
  );
}

function SubmitButton({
  label,
  busyLabel,
  className,
}: {
  label: string;
  busyLabel: string;
  className?: string;
}) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(submitting) => (
        <Button type="submit" disabled={submitting} className={className}>
          {submitting ? busyLabel : label}
        </Button>
      )}
    </form.Subscribe>
  );
}

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, PasswordField, PhoneField },
  formComponents: { SubmitButton },
});

export function Form({
  onSubmit,
  children,
  className = "grid gap-5",
}: {
  onSubmit: () => Promise<void>;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      noValidate
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const element = event.currentTarget;
        void onSubmit().then(() =>
          requestAnimationFrame(() =>
            element.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
          ),
        );
      }}
    >
      {children}
    </form>
  );
}
