"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { RecapNoteDTO } from "@/lib/types";
import { RECAP_NOTE_MAX } from "@/lib/validation";
import { Textarea } from "@/components/ui/Input";
import { SectionCard } from "@/components/recap/Primitives";

/**
 * Question 5 of the brief — what changes next period. One field, period-level,
 * not per focus area (those already have their own "next action").
 */
export function NextPeriodNote({
  note,
  title,
  hint,
  placeholder,
  onSave,
}: {
  note: RecapNoteDTO | null;
  title: string;
  hint: string;
  placeholder: string;
  onSave: (value: string) => Promise<void>;
}) {
  const stored = note?.nextPeriod ?? "";
  const [value, setValue] = useState(stored);
  const [saved, setSaved] = useState(false);

  // Re-seed from the server copy when it changes (it loads late, and changes
  // with the period), adjusting during render instead of in an effect.
  const [syncedStored, setSyncedStored] = useState(stored);
  if (syncedStored !== stored) {
    setSyncedStored(stored);
    setValue(stored);
  }

  async function commit() {
    if (value === stored) return;
    await onSave(value);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  }

  return (
    <SectionCard
      title={title}
      hint={hint}
      right={
        saved ? (
          <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-success">
            <Check size={10} strokeWidth={3} />
            Saved
          </span>
        ) : (
          <span className="font-mono text-[9px] tabular-nums text-ghost">
            {value.length}/{RECAP_NOTE_MAX}
          </span>
        )
      }
    >
      <Textarea
        value={value}
        maxLength={RECAP_NOTE_MAX}
        placeholder={placeholder}
        rows={2}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
      />
    </SectionCard>
  );
}
