"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePackageNameCompletion } from "@/hooks/usePackageNameCompletion";

const SIZE_STYLES = {
  compact: {
    container: "max-w-xs",
    input: "px-3 py-1.5 text-sm",
    button: "px-3 py-1.5 text-sm",
  },
  default: {
    container: "max-w-lg",
    input: "px-4 py-2.5 text-sm",
    button: "px-4 py-2.5 text-sm",
  },
  hero: {
    container: "max-w-2xl",
    input: "px-6 py-4 text-lg sm:text-xl",
    button: "px-6 py-4 text-base sm:text-lg",
  },
} as const;

export function PackageSearch({
  autoFocus = false,
  placeholder = "Search a package (e.g. dio, riverpod)",
  submitLabel = "Search",
  size = "default",
  onSelect,
}: {
  autoFocus?: boolean;
  placeholder?: string;
  submitLabel?: string;
  size?: keyof typeof SIZE_STYLES;
  /** When provided, called with the chosen name instead of navigating to /packages/[name]. */
  onSelect?: (name: string) => void;
}) {
  const sizeStyles = SIZE_STYLES[size];
  const router = useRouter();
  const allNames = usePackageNameCompletion();
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(-1);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (autoFocus && window.matchMedia("(min-width: 640px)").matches) {
      inputRef.current?.focus();
    }
    // Only ever run once on mount; re-focusing on later re-renders would steal focus back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return allNames.filter((name) => name.toLowerCase().includes(trimmed)).slice(0, 8);
  }, [query, allNames]);

  function selectName(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setOpen(false);
    setQuery("");
    setHighlighted(-1);
    if (onSelect) {
      onSelect(trimmed);
    } else {
      router.push(`/packages/${encodeURIComponent(trimmed)}`);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlighted((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((prev) => Math.max(prev - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectName(highlighted >= 0 && suggestions[highlighted] ? suggestions[highlighted] : query);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className={`relative w-full ${sizeStyles.container}`}>
      <div className="flex gap-2 rounded-xl transition-shadow focus-within:ring-2 focus-within:ring-[var(--accent)]">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlighted(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Search pub.dev packages"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls="package-search-listbox"
          aria-activedescendant={highlighted >= 0 ? `package-search-option-${highlighted}` : undefined}
          className={`w-full rounded-xl border outline-none ${sizeStyles.input}`}
          style={{
            borderColor: "var(--border)",
            background: "var(--surface-raised)",
            color: "var(--text-primary)",
          }}
        />
        <button
          type="button"
          onClick={() => selectName(query)}
          className={`shrink-0 rounded-xl font-medium ${sizeStyles.button}`}
          style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
        >
          {submitLabel}
        </button>
      </div>

      {open && suggestions.length > 0 && (
        <ul
          id="package-search-listbox"
          role="listbox"
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border shadow-sm"
          style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
        >
          {suggestions.map((name, i) => (
            <li key={name} id={`package-search-option-${i}`} role="option" aria-selected={i === highlighted}>
              <button
                type="button"
                onClick={() => selectName(name)}
                onMouseEnter={() => setHighlighted(i)}
                className="block w-full px-4 py-2 text-left text-sm"
                style={{
                  background: i === highlighted ? "var(--surface)" : "transparent",
                  color: "var(--text-primary)",
                }}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
