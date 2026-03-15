import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Goal } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

const QUERY_KEY = "/api/goals";

export function useGoals() {
  return useQuery<Goal[]>({
    queryKey: [QUERY_KEY],
  });
}

export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Goal, "id">) =>
      apiRequest("POST", "/api/goals", data).then((r) => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
}

export function useUpdateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Goal> & { id: number }) =>
      apiRequest("PATCH", `/api/goals/${id}`, data).then((r) => r.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/goals/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] }),
  });
}
