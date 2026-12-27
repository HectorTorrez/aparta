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
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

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
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id} className="text-foreground">
        {label}
        {optional && (
          <span className="font-normal text-muted-foreground">(opcional)</span>
        )}
      </FieldLabel>
      {children}
      {error ? (
        <FieldError id={`${id}-note`}>{error}</FieldError>
      ) : (
        hint && (
          <FieldDescription id={`${id}-note`}>{hint}</FieldDescription>
        )
      )}
    </Field>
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
  liveError?: string;
  clean?: (value: string) => string;
};

export function TextField({
  label,
  optional,
  hint,
  liveError,
  clean = (value) => value,
  ...props
}: TextFieldProps) {
  const { field, id, error: validationError } = useTextField();
  const error = liveError ?? validationError;
  return (
    <FieldFrame id={id} label={label} optional={optional} hint={hint} error={error}>
      <Input
        id={id}
        name={field.name}
        value={field.state.value}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(clean(event.target.value))}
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
      <InputGroup>
        <InputGroupInput
          id={id}
          name={field.name}
          type={visible ? "text" : "password"}
          value={field.state.value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-note` : undefined}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
          {...props}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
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
        <Select
          value={dialCode}
          onValueChange={(next) => {
            if (!next) return;
            setChosenCode(next);
            change(next, local);
          }}
        >
          <SelectTrigger aria-label="Código de país" className="w-32 shrink-0">
            <SelectValue>
              {country?.code} +{dialCode}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {!country && <SelectItem value={dialCode}>+{dialCode}</SelectItem>}
            {COUNTRY_CODES.map((item) => (
              <SelectItem key={item.code} value={item.dialCode}>
                {item.name} +{item.dialCode}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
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
        <Button type="submit" size="lg" disabled={submitting} className={className}>
          {submitting && <Spinner aria-hidden />}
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
