import useSWR from "swr";
import {
  ApplicationDTO,
  CandidateDTO,
  CategoryDTO,
  DailyPlanDTO,
  DayRatingDTO,
  EventDTO,
  LogEntryDTO,
  NetworkingInboxDTO,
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

export function useTodos() {
  const { data, error, isLoading, mutate } = useSWR<TodoDTO[]>("/api/todos", fetcher);
  return { todos: data ?? [], error, isLoading, mutate };
}

export function useDailyPlans(from?: string, to?: string) {
  const key = from && to ? `/api/daily-plans?from=${from}&to=${to}` : "/api/daily-plans";
  const { data, error, isLoading, mutate } = useSWR<DailyPlanDTO[]>(key, fetcher);
  return { dailyPlans: data ?? [], error, isLoading, mutate };
}

export function useCandidates(applicationId: string | null) {
  const key = applicationId
    ? `/api/networking/applications/${applicationId}/candidates`
    : null;
  const { data, error, isLoading, mutate } = useSWR<CandidateDTO[]>(key, fetcher);
  return { candidates: data ?? [], error, isLoading, mutate };
}

export function useNetworkingInbox() {
  const { data, error, isLoading, mutate } = useSWR<NetworkingInboxDTO>(
    "/api/networking/inbox",
    fetcher
  );
  return {
    candidates: data?.candidates ?? [],
    emptyApplications: data?.emptyApplications ?? [],
    error,
    isLoading,
    mutate,
  };
}
