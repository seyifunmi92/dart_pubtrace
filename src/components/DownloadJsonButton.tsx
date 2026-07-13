"use client";

export function DownloadJsonButton({ data, filename }: { data: unknown; filename: string }) {
  function handleDownload() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="rounded-md border px-3 py-1.5 text-sm"
      style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
    >
      Download raw JSON
    </button>
  );
}
