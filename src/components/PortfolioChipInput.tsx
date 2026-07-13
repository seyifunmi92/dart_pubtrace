"use client";

import { useRouter } from "next/navigation";
import { PackageSearch } from "@/components/PackageSearch";

function navigateToNames(router: ReturnType<typeof useRouter>, names: string[]) {
  const unique = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
  router.push(unique.length > 0 ? `/portfolio?p=${encodeURIComponent(unique.join(","))}` : "/portfolio");
}

export function PortfolioChipInput({ names }: { names: string[] }) {
  const router = useRouter();

  function addPackage(name: string) {
    navigateToNames(router, [...names, name]);
  }

  function removePackage(name: string) {
    navigateToNames(router, names.filter((n) => n !== name));
  }

  return (
    <div>
      {names.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {names.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
              style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
            >
              {name}
              <button
                type="button"
                onClick={() => removePackage(name)}
                aria-label={`Remove ${name} from portfolio`}
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}

      <PackageSearch
        placeholder="Add a package (e.g. provider)"
        submitLabel="Add"
        onSelect={addPackage}
      />
    </div>
  );
}
