"use client";

import { useState } from "react";
import { DAY_RATING_OPTIONS, DayRatingDTO, DayRatingValue } from "@/lib/types";
import { Textarea } from "@/components/ui/Input";

export function DayRatingPicker({
  rating,
  onSet,
}: {
  rating: DayRatingDTO | null;
  onSet: (rating: DayRatingValue, note: string | null) => void;
}) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(rating?.note ?? "");

  return (
    <div className="rounded-md border border-edge-strong bg-card p-[18px]">
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-dim">
          How was today?
        </h3>
        {rating && (
          <button
            onClick={() => setNoteOpen((o) => !o)}
            className="font-mono text-[10px] uppercase tracking-[0.1em] text-faint transition-colors hover:text-body"
          >
            {noteOpen ? "Hide note" : "Add note"}
          </button>
        )}
      </div>
      <div className="flex gap-2">
        {DAY_RATING_OPTIONS.map((opt) => {
          const active = rating?.rating === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => {
                onSet(opt.value, rating?.note ?? null);
                setNoteOpen(true);
              }}
              className="flex flex-1 flex-col items-center gap-1 rounded-[5px] border px-3 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-[border-color,background,color,transform] duration-150 hover:-translate-y-0.5"
              style={
                active
                  ? {
                      borderColor: "#fb923c",
                      background: "rgba(251,146,60,.12)",
                      color: "#fdba74",
                    }
                  : { borderColor: "#2a2c33", background: "#0f1013", color: "#8b90a0" }
              }
            >
              <span className="text-[20px] leading-none">{opt.emoji}</span>
              {opt.label}
            </button>
          );
        })}
      </div>
      {noteOpen && (
        <div className="mt-3">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => {
              if (rating) onSet(rating.rating, note.trim() || null);
            }}
            rows={2}
            placeholder="Anything worth remembering about today…"
          />
        </div>
      )}
    </div>
  );
}
