"use client";

import { useEffect, useState } from "react";
import { X, Brain } from "lucide-react";
import { cn } from "@/lib/utils";

// Common DiSC styles, in the app's notation (lower-case "i").
const COMMON_STYLES = ["D", "i", "S", "C", "iD", "iS", "Di", "DC", "SC", "Si", "CS", "CD"];

// Shown when "Profiling (DiSC)" is marked complete: the DiSC style must be recorded
// so it also appears on the candidate's profile.
export function DiscStyleModal({
  candidateName,
  initialStyle,
  onConfirm,
  onCancel,
}: {
  candidateName: string;
  initialStyle?: string | null;
  onConfirm: (style: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [style, setStyle] = useState(initialStyle ?? "");
  const [saving, setSaving] = useState(false);
  const value = style.trim();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  async function confirm() {
    if (!value) return;
    setSaving(true);
    await onConfirm(value);
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={(e) => e.stopPropagation()}>
      <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Brain className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Profiling complete</h2>
          </div>
          <button onClick={onCancel} className="text-muted-foreground transition-colors hover:text-foreground"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm text-muted-foreground">
            What is <strong className="text-foreground">{candidateName}</strong>&apos;s DiSC style? It will be saved to their profile.
          </p>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">DiSC style</label>
            <input
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirm(); } }}
              maxLength={30}
              autoFocus
              placeholder="iD, iS, SC…"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStyle(s)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  value === s ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <button onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground">
            Cancel
          </button>
          <button onClick={confirm} disabled={!value || saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50">
            {saving ? "Saving…" : "Save DiSC style"}
          </button>
        </div>
      </div>
    </div>
  );
}
