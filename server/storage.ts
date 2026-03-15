import { db } from "./db";
import {
  transactions,
  loans,
  budgets,
  goals,
  creditCardPayments,
  type InsertTransaction,
  type Transaction,
  type InsertLoan,
  type Loan,
  type InsertBudget,
  type Budget,
  type CreditCard,
  type InsertGoal,
  type Goal,
  type InsertCardPayment,
  type CardPayment,
  creditCards,
} from "@shared/schema";
import { eq, desc, ne, gte, lte, and } from "drizzle-orm";

export interface IStorage {
  getTransactions(exlude: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  deleteTransaction(id: number): Promise<void>;
  getLoans(): Promise<Loan[]>;
  upsertLoan(loan: InsertLoan): Promise<Loan>;
  getBudgets(month: string): Promise<Budget[]>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudget(id: number, budget: InsertBudget): Promise<Budget>;
  deleteBudget(id: number): Promise<void>;
  getGoals(): Promise<Goal[]>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: number, goal: Partial<InsertGoal>): Promise<Goal>;
  deleteGoal(id: number): Promise<void>;
  getCardPayments(): Promise<CardPayment[]>;
  createCardPayment(payment: InsertCardPayment): Promise<CardPayment>;
}

export class DatabaseStorage implements IStorage {
  async getTransactions(
    exclude?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<Transaction[]> {
    const conditions = [];

    if (exclude === "true") {
      conditions.push(ne(transactions.category, "LoanInterest"));
      conditions.push(ne(transactions.category, "LoanPayment"));
    }

    if (startDate) {
      conditions.push(gte(transactions.date, new Date(startDate)));
    }

    if (endDate) {
      conditions.push(lte(transactions.date, new Date(endDate)));
    }

    const query = db
      .select()
      .from(transactions)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(transactions.date));

    return await query;
  }

  async getCreditCardTransactions() {
    const credits = await db.select().from(creditCards);
    const today = new Date();

    const result = [];

    for (const credit of credits) {
      let startDate;

      if (credit.billingDate > today.getDate()) {
        startDate = new Date(
          today.getFullYear(),
          today.getMonth() - 1,
          credit.billingDate + 1,
        );
      } else {
        startDate = new Date(
          today.getFullYear(),
          today.getMonth(),
          credit.billingDate + 1,
        );
      }

      console.log(`start date ${startDate} and endDate ${today}`);

      const creditTransactions = await this.getTransactions(
        "true",
        startDate,
        today,
      );

      const filtered = creditTransactions.filter((t) => t.mode === credit.name);

      result.push(...filtered);
    }

    return result;
  }

  async createTransaction(
    transaction: InsertTransaction,
  ): Promise<Transaction> {
    const [created] = await db
      .insert(transactions)
      .values(transaction)
      .returning();
    return created;
  }

  async deleteTransaction(id: number): Promise<void> {
    await db.delete(transactions).where(eq(transactions.id, id));
  }

  async getLoans(): Promise<Loan[]> {
    return await db.select().from(loans);
  }

  async upsertLoan(loan: InsertLoan): Promise<Loan> {
    const existing = await this.getLoans();
    if (existing.length > 0) {
      const [updated] = await db
        .update(loans)
        .set(loan)
        .where(eq(loans.id, existing[0].id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(loans).values(loan).returning();
    return created;
  }

  async getBudgets(month: string): Promise<Budget[]> {
    return await db
      .select()
      .from(budgets)
      .where(eq(budgets.month, month))
      .orderBy(desc(budgets.month));
  }

  async createBudget(budget: InsertBudget): Promise<Budget> {
    const [created] = await db.insert(budgets).values(budget).returning();
    return created;
  }

  async updateBudget(id: number, budget: InsertBudget): Promise<Budget> {
    const [updated] = await db
      .update(budgets)
      .set(budget)
      .where(eq(budgets.id, id))
      .returning();
    return updated;
  }

  async deleteBudget(id: number): Promise<void> {
    await db.delete(budgets).where(eq(budgets.id, id));
  }

  async getCreditCards(): Promise<CreditCard[]> {
    return await db.select().from(creditCards);
  }

  async getGoals(): Promise<Goal[]> {
    return await db.select().from(goals).orderBy(desc(goals.id));
  }

  async createGoal(goal: InsertGoal): Promise<Goal> {
    const [created] = await db.insert(goals).values(goal).returning();
    return created;
  }

  async updateGoal(id: number, goal: Partial<InsertGoal>): Promise<Goal> {
    const [updated] = await db
      .update(goals)
      .set(goal)
      .where(eq(goals.id, id))
      .returning();
    return updated;
  }

  async deleteGoal(id: number): Promise<void> {
    await db.delete(goals).where(eq(goals.id, id));
  }

  async getCardPayments(): Promise<CardPayment[]> {
    return await db.select().from(creditCardPayments).orderBy(desc(creditCardPayments.paidAt));
  }

  async createCardPayment(payment: InsertCardPayment): Promise<CardPayment> {
    const [created] = await db.insert(creditCardPayments).values(payment).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
