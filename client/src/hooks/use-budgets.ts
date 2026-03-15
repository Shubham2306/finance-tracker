import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { apiRequest, queryClient } from "@/lib/queryClient";

// Fetch budgets
export function useBudgets(selectedMonth?: string) {
  return useQuery({
    queryKey: [api.budgets.list.path, selectedMonth],
    queryFn: async () => {
      const url = selectedMonth
        ? `${api.budgets.list.path}?month=${selectedMonth}`
        : api.budgets.list.path;

      const response = await fetch(url);
      const data = await response.json();

      const result = api.budgets.list.responses[200].safeParse(data);

      if (!result.success) {
        console.error(
          "[Zod] budgets.list validation failed:",
          result.error.format(),
        );
        throw new Error("Invalid response format");
      }

      return result.data;
    },
  });
}

//
// Create Budget
//
export function useCreateBudget() {
  return useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", api.budgets.create.path, data);

      const json = await response.json();

      const result = api.budgets.create.responses[201].safeParse(json);

      if (!result.success) {
        console.error(
          "[Zod] budgets.create validation failed:",
          result.error.format(),
        );
        throw new Error("Invalid response format");
      }

      return result.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [api.budgets.list.path],
      });
    },
  });
}

//
// Delete Budget
//
export function useDeleteBudget() {
  return useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(
        "DELETE",
        api.budgets.delete.path.replace(":id", String(id)),
        {}
      );
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [api.budgets.list.path],
      });
    },
  });
}