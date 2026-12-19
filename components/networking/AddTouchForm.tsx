"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { dateKey } from "@/lib/dateUtils";
import {
  TOUCH_CHANNEL_OPTIONS,
  TOUCH_DIRECTION_OPTIONS,
  TouchChannel,
  TouchDirection,
} from "@/lib/types";

export interface NewTouch {
  date: string;
  direction: TouchDirection;
  channel: TouchChannel;
  note: string | null;
}

export function AddTouchForm({
  onAdd,
}: {
  // Resolves to an error message, or null once saved.
  onAdd: (data: NewTouch) => Promise<string | null>;
}) {
  const [date, setDate] = useState(() => dateKey(new Date()));
  const [direction, setDirection] = useState<TouchDirection>("SENT");
  const [channel, setChannel] = useState<TouchChannel>("LINKEDIN");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const failure = await onAdd({ date, direction, channel, note: note.trim() || null });
      setError(failure);
      if (failure) return;
      setDate(dateKey(new Date()));
      setNote("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor="touch-date">Date</Label>
          {/* A future touch would stay "last" and outrank everything logged until then. */}
          <Input
            id="touch-date"
            type="date"
            value={date}
            max={dateKey(new Date())}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="touch-direction">Direction</Label>
          <Select
            id="touch-direction"
            value={direction}
            onChange={(e) => setDirection(e.target.value as TouchDirection)}
          >
            {TOUCH_DIRECTION_OPTIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="touch-channel">Channel</Label>
          <Select
            id="touch-channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as TouchChannel)}
          >
            {TOUCH_CHANNEL_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="mt-3">
        <Label htmlFor="touch-note">Note</Label>
        <Textarea
          id="touch-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="What was said (optional)"
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12px] text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="sm" disabled={submitting} className="mt-3">
        {submitting ? "Adding…" : "+ Add touch"}
      </Button>
    </form>
  );
}
