export type CountryCode = {
  code: string;
  dialCode: string;
  name: string;
  flag: string;
  placeholder: string;
};

export const DEFAULT_DIAL_CODE = "503";
export const PHONE_MIN_DIGITS = 8;
export const PHONE_MAX_DIGITS = 15;
const MIN_LOCAL_DIGITS = 6;

export const COUNTRY_CODES: readonly CountryCode[] = [
  { code: "SV", dialCode: "503", name: "El Salvador", flag: "🇸🇻", placeholder: "7000 0000" },
  { code: "GT", dialCode: "502", name: "Guatemala", flag: "🇬🇹", placeholder: "5555 0000" },
  { code: "HN", dialCode: "504", name: "Honduras", flag: "🇭🇳", placeholder: "9999 0000" },
  { code: "NI", dialCode: "505", name: "Nicaragua", flag: "🇳🇮", placeholder: "8888 0000" },
  { code: "CR", dialCode: "506", name: "Costa Rica", flag: "🇨🇷", placeholder: "8888 0000" },
  { code: "PA", dialCode: "507", name: "Panamá", flag: "🇵🇦", placeholder: "6000 0000" },
  { code: "US", dialCode: "1", name: "Estados Unidos / Canadá", flag: "🇺🇸", placeholder: "213 555 0147" },
  { code: "MX", dialCode: "52", name: "México", flag: "🇲🇽", placeholder: "55 1234 5678" },
  { code: "CO", dialCode: "57", name: "Colombia", flag: "🇨🇴", placeholder: "300 123 4567" },
  { code: "ES", dialCode: "34", name: "España", flag: "🇪🇸", placeholder: "612 345 678" },
  { code: "AR", dialCode: "54", name: "Argentina", flag: "🇦🇷", placeholder: "11 1234 5678" },
  { code: "CL", dialCode: "56", name: "Chile", flag: "🇨🇱", placeholder: "9 1234 5678" },
  { code: "PE", dialCode: "51", name: "Perú", flag: "🇵🇪", placeholder: "999 123 456" },
  { code: "EC", dialCode: "593", name: "Ecuador", flag: "🇪🇨", placeholder: "99 123 4567" },
  { code: "VE", dialCode: "58", name: "Venezuela", flag: "🇻🇪", placeholder: "412 123 4567" },
  { code: "DO", dialCode: "1809", name: "República Dominicana", flag: "🇩🇴", placeholder: "555 0100" },
  { code: "PR", dialCode: "1787", name: "Puerto Rico", flag: "🇵🇷", placeholder: "555 0100" },
  { code: "BO", dialCode: "591", name: "Bolivia", flag: "🇧🇴", placeholder: "7000 0000" },
  { code: "PY", dialCode: "595", name: "Paraguay", flag: "🇵🇾", placeholder: "981 123 456" },
  { code: "UY", dialCode: "598", name: "Uruguay", flag: "🇺🇾", placeholder: "99 123 456" },
  { code: "BR", dialCode: "55", name: "Brasil", flag: "🇧🇷", placeholder: "11 91234 5678" },
  { code: "GB", dialCode: "44", name: "Reino Unido", flag: "🇬🇧", placeholder: "7700 900077" },
  { code: "FR", dialCode: "33", name: "Francia", flag: "🇫🇷", placeholder: "6 12 34 56 78" },
  { code: "IT", dialCode: "39", name: "Italia", flag: "🇮🇹", placeholder: "312 345 6789" },
  { code: "DE", dialCode: "49", name: "Alemania", flag: "🇩🇪", placeholder: "151 2345 6789" },
];

const COUNTRIES_BY_DIAL_DESC = [...COUNTRY_CODES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length,
);

const CENTRAL_AMERICA_CODES = new Set(["502", "503", "504", "505", "506", "507"]);

export function findCountryByDialCode(
  dialCode: string,
): CountryCode | undefined {
  const clean = dialCode.replace(/\D/g, "");
  return COUNTRY_CODES.find((country) => country.dialCode === clean);
}

export function detectCountryCode(digits: string): CountryCode | undefined {
  const clean = digits.replace(/\D/g, "");
  return COUNTRIES_BY_DIAL_DESC.find((country) =>
    clean.startsWith(country.dialCode),
  );
}

export function formatLocalPhone(
  local: string,
  dialCode = DEFAULT_DIAL_CODE,
): string {
  const digits = local.replace(/\D/g, "");
  if (!digits) return "";
  if (CENTRAL_AMERICA_CODES.has(dialCode)) {
    return digits.length > 4
      ? `${digits.slice(0, 4)} ${digits.slice(4)}`
      : digits;
  }
  if (dialCode === "1") {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (dialCode === "52" && digits.length <= 10) {
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
  }
  if (dialCode === "34") {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  if (digits.length <= 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
}

export function sanitizeLocalDigits(
  input: string,
  dialCode = DEFAULT_DIAL_CODE,
): string {
  const cleanDial = dialCode.replace(/\D/g, "");
  const maxLocal = Math.max(1, PHONE_MAX_DIGITS - cleanDial.length);
  return input.replace(/\D/g, "").slice(0, maxLocal);
}

export function splitInternationalPhone(
  input: string,
  fallbackDialCode = DEFAULT_DIAL_CODE,
): { dialCode: string; local: string } {
  const trimmed = input.trim();
  const cleanFallback = fallbackDialCode.replace(/\D/g, "") || DEFAULT_DIAL_CODE;
  if (!trimmed) return { dialCode: cleanFallback, local: "" };
  const hasIntlPrefix = trimmed.startsWith("+") || trimmed.startsWith("00");
  const rawDigits = (trimmed.startsWith("00") ? trimmed.slice(2) : trimmed).replace(
    /\D/g,
    "",
  );
  if (!rawDigits) return { dialCode: cleanFallback, local: "" };
  if (hasIntlPrefix) {
    const matched = detectCountryCode(rawDigits);
    if (matched) {
      return {
        dialCode: matched.dialCode,
        local: sanitizeLocalDigits(
          rawDigits.slice(matched.dialCode.length),
          matched.dialCode,
        ),
      };
    }
    const dialLen = rawDigits.length > 10 ? 3 : rawDigits.length > 8 ? 2 : 1;
    const dialCode = rawDigits.slice(0, dialLen);
    return {
      dialCode,
      local: sanitizeLocalDigits(rawDigits.slice(dialLen), dialCode),
    };
  }
  if (rawDigits.length >= 10) {
    const matched = detectCountryCode(rawDigits);
    if (matched && rawDigits.length - matched.dialCode.length >= MIN_LOCAL_DIGITS) {
      return {
        dialCode: matched.dialCode,
        local: sanitizeLocalDigits(
          rawDigits.slice(matched.dialCode.length),
          matched.dialCode,
        ),
      };
    }
  }
  return {
    dialCode: cleanFallback,
    local: sanitizeLocalDigits(rawDigits, cleanFallback),
  };
}

export function composeInternationalPhone(
  dialCode: string,
  local: string,
): string {
  const cleanLocal = local.replace(/\D/g, "");
  if (!cleanLocal) return "";
  const cleanDial = dialCode.replace(/\D/g, "") || DEFAULT_DIAL_CODE;
  const maxLocal = Math.max(1, PHONE_MAX_DIGITS - cleanDial.length);
  return `+${cleanDial}${cleanLocal.slice(0, maxLocal)}`;
}

const ALL_ZEROS = /^0+$/;

export function sanitizePhoneForLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (
    digits.length < PHONE_MIN_DIGITS ||
    digits.length > PHONE_MAX_DIGITS ||
    ALL_ZEROS.test(digits)
  ) {
    return "";
  }
  return digits;
}

export function storedPhone(
  input: string,
  defaultDialCode = DEFAULT_DIAL_CODE,
): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const hasIntlPrefix = trimmed.startsWith("+") || trimmed.startsWith("00");
  const rawDigits = (trimmed.startsWith("00") ? trimmed.slice(2) : trimmed).replace(
    /\D/g,
    "",
  );
  if (!rawDigits || ALL_ZEROS.test(rawDigits)) return "";
  if (hasIntlPrefix) return rawDigits.slice(0, PHONE_MAX_DIGITS);
  const cleanDefault = defaultDialCode.replace(/\D/g, "") || DEFAULT_DIAL_CODE;
  if (cleanDefault === DEFAULT_DIAL_CODE && rawDigits.length === 8) {
    return `${DEFAULT_DIAL_CODE}${rawDigits}`;
  }
  if (rawDigits.length >= 10 && rawDigits.length <= PHONE_MAX_DIGITS) {
    return rawDigits;
  }
  return `${cleanDefault}${rawDigits}`.slice(0, PHONE_MAX_DIGITS);
}

export function isValidPhone(
  input: string,
  defaultDialCode = DEFAULT_DIAL_CODE,
): boolean {
  const trimmed = input.trim();
  if (!trimmed) return true;
  const hasIntlPrefix = trimmed.startsWith("+") || trimmed.startsWith("00");
  const rawDigits = (trimmed.startsWith("00") ? trimmed.slice(2) : trimmed).replace(
    /\D/g,
    "",
  );
  if (!rawDigits || ALL_ZEROS.test(rawDigits)) return false;
  if (hasIntlPrefix) {
    if (rawDigits.length < PHONE_MIN_DIGITS || rawDigits.length > PHONE_MAX_DIGITS) {
      return false;
    }
    const matched = detectCountryCode(rawDigits);
    if (matched) {
      return rawDigits.length - matched.dialCode.length >= MIN_LOCAL_DIGITS;
    }
    return true;
  }
  const cleanDefault = defaultDialCode.replace(/\D/g, "") || DEFAULT_DIAL_CODE;
  if (cleanDefault === DEFAULT_DIAL_CODE && rawDigits.length === 8) {
    return true;
  }
  return rawDigits.length >= 10 && rawDigits.length <= PHONE_MAX_DIGITS;
}

export function formatStoredPhone(stored: string): string {
  const digits = stored.replace(/\D/g, "");
  if (!digits) return "";
  const matched = detectCountryCode(digits);
  if (matched && digits.length > matched.dialCode.length) {
    const local = digits.slice(matched.dialCode.length);
    return `+${matched.dialCode} ${formatLocalPhone(local, matched.dialCode)}`;
  }
  return `+${digits}`;
}
