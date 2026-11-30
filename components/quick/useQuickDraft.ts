"use client";

import { useEffect, useState } from "react";
import { FocusArea, Pillar } from "@/lib/types";
import { isTimerState, TimerState } from "@/lib/sessionTimer";

export type LogMode = "timer" | "manual";

export interface QuickDraft {
  pillar: Pillar;
  task: string;
  output: string;
  focusArea: FocusArea | null;
  mode: LogMode;
  timer: TimerState | null;
}

const STORAGE_KEY = "quickLog.draft.v1";

const EMPTY: QuickDraft = {
  pillar: "FUNDAMENTALS",
  task: "",
  output: "",
  focusArea: null,
  mode: "timer",
  timer: null,
};

function load(): QuickDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const saved = JSON.parse(raw) as Partial<QuickDraft>;
    return {
      ...EMPTY,
      ...saved,
      timer: isTimerState(saved.timer) ? saved.timer : null,
    };
  } catch {
    return EMPTY;
  }
}

// The form and a running timer are kept in localStorage, so a session survives
// a reload, a reboot, and pinning/unpinning the window (which remounts the panel).
export function useQuickDraft() {
  const [draft, setDraft] = useState<QuickDraft>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  // Read after mount: the server render has no localStorage
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from storage
    setDraft(load());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Storage full or blocked: the draft just won't survive a reload
    }
  }, [draft, loaded]);

  function update(patch: Partial<QuickDraft>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  return { draft, update, loaded };
}
