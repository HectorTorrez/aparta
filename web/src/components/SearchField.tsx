import { useHotkey } from "@tanstack/react-hotkeys";
import { useDebouncedCallback } from "@tanstack/react-pacer";
import { Search } from "lucide-react";
import { useRef } from "react";

const SEARCH_WAIT_MS = 200;

export function SearchField({
  label,
  value,
  onSearch,
}: {
  label: string;
  value: string | undefined;
  onSearch: (value: string | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const search = useDebouncedCallback(
    (text: string) => onSearch(text.trim() || undefined),
    { wait: SEARCH_WAIT_MS },
  );
  useHotkey("/", () => input.current?.focus());
  return (
    <label className="relative block min-w-0 grow basis-64">
      <span className="sr-only">{label}</span>
      <Search
        size={18}
        aria-hidden
        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted"
      />
      <input
        ref={input}
        type="search"
        defaultValue={value}
        placeholder={label}
        aria-keyshortcuts="/"
        onChange={(event) => search(event.target.value)}
        className="h-11 w-full rounded-xl border border-control bg-surface pr-3 pl-10 text-base placeholder:text-ink-muted"
      />
    </label>
  );
}
