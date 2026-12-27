import { useHotkey } from "@tanstack/react-hotkeys";
import { useDebouncedCallback } from "@tanstack/react-pacer";
import { Search } from "lucide-react";
import { useRef } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";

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
    <InputGroup className="w-auto min-w-0 grow basis-64">
      <InputGroupAddon>
        <Search aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        ref={input}
        type="search"
        aria-label={label}
        defaultValue={value}
        placeholder={label}
        aria-keyshortcuts="/"
        onChange={(event) => search(event.target.value)}
      />
    </InputGroup>
  );
}
