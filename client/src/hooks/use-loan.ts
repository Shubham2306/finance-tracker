import { useQuery, useMutation } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loan, InsertLoan } from "@shared/schema";

export function useLoan() {
  return useQuery<Loan[]>({
    queryKey: [api.loans.get.path],
  });
}

export function useUpsertLoan() {
  return useMutation({
    mutationFn: async (loan: InsertLoan) => {
      const res = await apiRequest("POST", api.loans.upsert.path, loan);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.loans.get.path] });
    },
  });
}
