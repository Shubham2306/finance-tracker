import { z } from "zod";
import {
  insertTransactionSchema,
  transactions,
  loans,
  insertLoanSchema,
  budgets,
  insertBudgetSchema,
  goals,
  insertGoalSchema,
  creditCardPayments,
  insertCardPaymentSchema,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  transactions: {
    list: {
      method: "GET" as const,
      path: "/api/transactions" as const,
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/transactions" as const,
      input: insertTransactionSchema,
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/transactions/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  loans: {
    get: {
      method: "GET" as const,
      path: "/api/loans" as const,
      responses: {
        200: z.array(z.custom<typeof loans.$inferSelect>()),
      },
    },
    upsert: {
      method: "POST" as const,
      path: "/api/loans" as const,
      input: insertLoanSchema,
      responses: {
        201: z.custom<typeof loans.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  budgets: {
    list: {
      method: "GET" as const,
      path: "/api/budgets" as const,
      responses: {
        200: z.array(z.custom<typeof budgets.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/budgets" as const,
      input: insertBudgetSchema,
      responses: {
        201: z.custom<typeof budgets.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/budgets/:id" as const,
      input: insertBudgetSchema,
      responses: {
        200: z.custom<typeof budgets.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/budgets/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  creditcards: {
    list: {
      method: "GET" as const,
      path: "/api/creditcards" as const,
      responses: {
        200: z.array(z.custom<typeof budgets.$inferSelect>()),
      },
    },
    transactions: {
      method: "GET" as const,
      path: "/api/credit/transactions" as const,
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
      },
    },
    payments: {
      method: "GET" as const,
      path: "/api/creditcards/payments" as const,
      responses: {
        200: z.array(z.custom<typeof creditCardPayments.$inferSelect>()),
      },
    },
    pay: {
      method: "POST" as const,
      path: "/api/creditcards/:id/pay" as const,
      input: insertCardPaymentSchema,
      responses: {
        201: z.custom<typeof creditCardPayments.$inferSelect>(),
        400: z.object({ message: z.string() }),
      },
    },
  },
  goals: {
    list: {
      method: "GET" as const,
      path: "/api/goals" as const,
      responses: {
        200: z.array(z.custom<typeof goals.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/goals" as const,
      input: insertGoalSchema,
      responses: {
        201: z.custom<typeof goals.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/goals/:id" as const,
      responses: {
        200: z.custom<typeof goals.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/goals/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  auth: {
    login: {
      method: "POST" as const,
      path: "/api/login" as const,
      responses: {
        200: z.number(),
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>,
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type TransactionInput = z.infer<typeof api.transactions.create.input>;
export type TransactionResponse = z.infer<
  (typeof api.transactions.create.responses)[201]
>;
