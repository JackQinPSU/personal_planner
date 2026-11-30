import { describe, expect, it } from "vitest";
import {
  elapsedMs,
  finishTimer,
  formatClock,
  isTimerState,
  pauseTimer,
  resumeTimer,
  startTimer,
  timesOnDay,
  toTimeInput,
} from "@/lib/sessionTimer";

const MIN = 60_000;
const T0 = new Date(2026, 10, 30, 9, 0).getTime();

describe("session timer", () => {
  it("counts wall time while running", () => {
    const t = startTimer(T0);
    expect(elapsedMs(t, T0 + 25 * MIN)).toBe(25 * MIN);
  });

  it("excludes pauses from worked time", () => {
    let t = startTimer(T0);
    t = pauseTimer(t, T0 + 20 * MIN);
    expect(elapsedMs(t, T0 + 50 * MIN)).toBe(20 * MIN); // frozen while paused
    t = resumeTimer(t, T0 + 30 * MIN);
    expect(elapsedMs(t, T0 + 45 * MIN)).toBe(35 * MIN);
  });

  it("ignores repeated pause and resume", () => {
    let t = startTimer(T0);
    t = pauseTimer(t, T0 + 10 * MIN);
    t = pauseTimer(t, T0 + 20 * MIN);
    expect(t.pausedAt).toBe(T0 + 10 * MIN);
    t = resumeTimer(t, T0 + 30 * MIN);
    t = resumeTimer(t, T0 + 40 * MIN);
    expect(t.pausedMs).toBe(20 * MIN);
  });

  it("logs real start, end and worked minutes", () => {
    let t = startTimer(T0);
    t = pauseTimer(t, T0 + 30 * MIN);
    t = resumeTimer(t, T0 + 40 * MIN);
    const done = finishTimer(t, T0 + 70 * MIN);
    expect(done.startedAt.getTime()).toBe(T0);
    expect(done.endedAt.getTime()).toBe(T0 + 70 * MIN);
    expect(done.durationMinutes).toBe(60);
  });

  it("ends at the pause when stopped while paused", () => {
    const t = pauseTimer(startTimer(T0), T0 + 45 * MIN);
    const done = finishTimer(t, T0 + 3 * 60 * MIN);
    expect(done.endedAt.getTime()).toBe(T0 + 45 * MIN);
    expect(done.durationMinutes).toBe(45);
  });

  it("logs at least one minute", () => {
    expect(finishTimer(startTimer(T0), T0 + 5000).durationMinutes).toBe(1);
  });

  it("formats the clock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(42 * MIN + 7000)).toBe("42:07");
    expect(formatClock(62 * MIN + 3000)).toBe("1:02:03");
  });

  it("validates stored state", () => {
    expect(isTimerState(startTimer(T0))).toBe(true);
    expect(isTimerState({ startedAt: "x", pausedMs: 0, pausedAt: null })).toBe(false);
    expect(isTimerState(null)).toBe(false);
  });
});

describe("editing times", () => {
  const day = new Date(2026, 10, 30);

  it("builds local times on the entry's day", () => {
    const { startedAt, endedAt } = timesOnDay(day, "09:05", "10:30");
    expect(toTimeInput(startedAt)).toBe("09:05");
    expect(toTimeInput(endedAt)).toBe("10:30");
    expect(startedAt.getDate()).toBe(30);
  });

  it("rolls an earlier end time over midnight", () => {
    const { startedAt, endedAt } = timesOnDay(day, "23:30", "00:40");
    expect((endedAt.getTime() - startedAt.getTime()) / MIN).toBe(70);
    expect(endedAt.getDate()).toBe(1);
  });
});
