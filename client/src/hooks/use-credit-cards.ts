import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { apiRequest, queryClient } from "@/lib/queryClient";

export function useCreditCards() {
  return useQuery({
    queryKey: [api.creditcards.list.path],
    queryFn: async () => {
      const response = await fetch(api.creditcards.list.path);
      const data = await response.json();
      const result = api.creditcards.list.responses[200].safeParse(data);
      if (!result.success) {
        console.error("[Zod] credit_card.list validation failed:", result.error.format());
        throw new Error("Invalid response format");
      }
      return result.data;
    },
  });
}

export function useCreditCardsTransactions() {
  return useQuery({
    queryKey: [api.creditcards.transactions.path],
    queryFn: async () => {
      const response = await fetch(api.creditcards.transactions.path);
      const data = await response.json();
      const result = api.creditcards.transactions.responses[200].safeParse(data);
      if (!result.success) {
        console.error("[Zod] credit_card.list validation failed:", result.error.format());
        throw new Error("Invalid response format");
      }
      return result.data;
    },
  });
}

export function useCardPayments() {
  return useQuery({
    queryKey: [api.creditcards.payments.path],
    queryFn: async () => {
      const response = await fetch(api.creditcards.payments.path);
      return response.json();
    },
  });
}

export function useMarkCardPaid() {
  return useMutation({
    mutationFn: async ({ cardId, amount }: { cardId: number; amount: number }) => {
      return apiRequest("POST", `/api/creditcards/${cardId}/pay`, { amount });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.creditcards.payments.path] });
    },
  });
}
