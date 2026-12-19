import useSWR from "swr";
import {
  ApplicationDTO,
  CategoryDTO,
  ContactDTO,
  DailyPlanDTO,
  DayRatingDTO,
  EventDTO,
  FocusResultDTO,
  FocusTargetDTO,
  LogEntryDTO,
  RecapNoteDTO,
  RecapPeriod,
  TodoDTO,
} from "@/lib/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useApplications() {
  const { data, error, isLoading, mutate } = useSWR<ApplicationDTO[]>(
    "/api/applications",
    fetcher
  );
  return { applications: data ?? [], error, isLoading, mutate };
}

// Non-archived contacts, each with its full touch log.
export function useContacts() {
  const { data, error, isLoading, mutate } = useSWR<ContactDTO[]>("/api/contacts", fetcher);
  return { contacts: data ?? [], error, isLoading, mutate };
}

export function useCategories() {
  const { data, error, isLoading, mutate } = useSWR<CategoryDTO[]>(
    "/api/categories",
    fetcher
  );
  return { categories: data ?? [], error, isLoading, mutate };
}

export function useEvents(from?: string, to?: string) {
  const key = from && to ? `/api/events?from=${from}&to=${to}` : "/api/events";
  const { data, error, isLoading, mutate } = useSWR<EventDTO[]>(key, fetcher);
  return { events: data ?? [], error, isLoading, mutate };
}

export function useLogEntries(from?: string, to?: string) {
  const key = from && to ? `/api/log-entries?from=${from}&to=${to}` : "/api/log-entries";
  const { data, error, isLoading, mutate } = useSWR<LogEntryDTO[]>(key, fetcher);
  return { logEntries: data ?? [], error, isLoading, mutate };
}

export function useDayRatings(from?: string, to?: string) {
  const key = from && to ? `/api/day-ratings?from=${from}&to=${to}` : "/api/day-ratings";
  const { data, error, isLoading, mutate } = useSWR<DayRatingDTO[]>(key, fetcher);
  return { dayRatings: data ?? [], error, isLoading, mutate };
}

// The API returns open items only unless asked for the history (see
// app/api/todos/route.ts). The default key stays exactly "/api/todos" so the
// dashboard's cache entry and its mutate calls are untouched.
export function useTodos(includeDone = false) {
  const { data, error, isLoading, mutate } = useSWR<TodoDTO[]>(
    includeDone ? "/api/todos?done=1" : "/api/todos",
    fetcher
  );
  return { todos: data ?? [], error, isLoading, mutate };
}

export function useDailyPlans(from?: string, to?: string) {
  const key = from && to ? `/api/daily-plans?from=${from}&to=${to}` : "/api/daily-plans";
  const { data, error, isLoading, mutate } = useSWR<DailyPlanDTO[]>(key, fetcher);
  return { dailyPlans: data ?? [], error, isLoading, mutate };
}

// Weekly focus-area goals. Rows only exist for edited areas — callers layer
// them over the defaults with resolveTargets(), so `[]` is a valid answer.
export function useFocusTargets() {
  const { data, error, isLoading, mutate } = useSWR<FocusTargetDTO[]>(
    "/api/focus-targets",
    fetcher
  );
  return { focusTargets: data ?? [], error, isLoading, mutate };
}

export function useFocusResults(period: RecapPeriod, startKey: string) {
  const { data, error, isLoading, mutate } = useSWR<FocusResultDTO[]>(
    `/api/focus-results?period=${period}&start=${startKey}`,
    fetcher
  );
  return { focusResults: data ?? [], error, isLoading, mutate };
}

export function useRecapNote(period: RecapPeriod, startKey: string) {
  const { data, error, isLoading, mutate } = useSWR<RecapNoteDTO[]>(
    `/api/recap-notes?period=${period}&start=${startKey}`,
    fetcher
  );
  return { recapNote: data?.[0] ?? null, error, isLoading, mutate };
}
