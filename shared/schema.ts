import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  amount: integer("amount").notNull(), // stored in cents
  description: text("description").notNull(),
  date: timestamp("date").notNull().defaultNow(),
  type: text("type").notNull(), // 'income' | 'expense' | 'loan_payment' | 'loan_interest'
  category: text("category").notNull(),
  mode: text("mode"),
});

export const loans = pgTable("loans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  principalAmount: integer("principal_amount").notNull(), // stored in cents
  interestRate: text("interest_rate").notNull(), // percentage as string, e.g., "7.5"
  startDate: timestamp("start_date").notNull().defaultNow(),
  termMonths: integer("term_months").notNull(),
});

export const budgets = pgTable("budgets", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(), // 'food' | 'travel' | 'home' | 'misc' | 'grocery'
  description: text("description").notNull(),
  amount: integer("amount").notNull(), // stored in cents
  month: text("month").notNull(), // YYYY-MM format
});

export const creditCards = pgTable("credit_cards", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  creditLimit: integer("credit_limit").notNull(),
  billingDate: integer("billing_date").notNull(), // day of month (1–31)
});

export const goals = pgTable("goals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  targetAmount: integer("target_amount").notNull(),
  savedAmount: integer("saved_amount").notNull().default(0),
  deadline: timestamp("deadline").notNull(),
  color: text("color").notNull().default("blue"),
  completed: boolean("completed").notNull().default(false),
});

export const creditCardPayments = pgTable("credit_card_payments", {
  id: serial("id").primaryKey(),
  cardId: integer("card_id").notNull(),
  amount: integer("amount").notNull(), // stored in paise
  paidAt: timestamp("paid_at").notNull().defaultNow(),
  note: text("note"),
});

export const insertCardPaymentSchema = createInsertSchema(creditCardPayments).omit({ id: true });
export type InsertCardPayment = z.infer<typeof insertCardPaymentSchema>;
export type CardPayment = typeof creditCardPayments.$inferSelect;

export const insertGoalSchema = createInsertSchema(goals).omit({ id: true });
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
});

export const insertLoanSchema = createInsertSchema(loans).omit({
  id: true,
});

export const insertBudgetSchema = createInsertSchema(budgets).omit({
  id: true,
});

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertLoan = z.infer<typeof insertLoanSchema>;
export type Loan = typeof loans.$inferSelect;
export type InsertBudget = z.infer<typeof insertBudgetSchema>;
export type Budget = typeof budgets.$inferSelect;
export type CreditCard = typeof creditCards.$inferSelect;
