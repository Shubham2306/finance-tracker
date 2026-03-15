import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { format } from "date-fns";

async function seedDatabase() {
  const existing = await storage.getTransactions();
  if (existing.length === 0) {
    await storage.createTransaction({
      amount: 500000,
      description: "Monthly Salary",
      type: "income",
      category: "Salary",
      date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    });
    await storage.createTransaction({
      amount: 15000,
      description: "Groceries",
      type: "expense",
      category: "Food",
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    });
    await storage.createTransaction({
      amount: 5000,
      description: "Internet Bill",
      type: "expense",
      category: "Utilities",
      date: new Date(),
    });
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // Seed the database after routes registration in background
  seedDatabase().catch(console.error);

  app.get(api.transactions.list.path, async (req, res) => {
    const data = await storage.getTransactions(req.query.excludeLoan as string);
    res.json(data);
  });

  app.get(api.loans.get.path, async (req, res) => {
    const data = await storage.getLoans();
    res.json(data);
  });

  app.post(api.loans.upsert.path, async (req, res) => {
    try {
      const input = api.loans.upsert.input.parse({
        ...req.body,
        startDate: req.body.startDate
          ? new Date(req.body.startDate)
          : undefined,
      });
      const updated = await storage.upsertLoan(input);
      res.status(201).json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.post(api.transactions.create.path, async (req, res) => {
    try {
      const input = api.transactions.create.input.parse({
        ...req.body,
        date: req.body.date ? new Date(req.body.date) : undefined,
      });
      const created = await storage.createTransaction(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.delete(api.transactions.delete.path, async (req, res) => {
    await storage.deleteTransaction(Number(req.params.id));
    res.status(204).end();
  });

  app.get(api.budgets.list.path, async (req, res) => {
    // Get the month from query params, default to current month if not provided
    const month = req.query.month || format(new Date(), "yyyy-MM");
    const data = await storage.getBudgets(String(month));
    res.json(data);
  });

  app.post(api.budgets.create.path, async (req, res) => {
    try {
      const input = api.budgets.create.input.parse(req.body);
      const created = await storage.createBudget(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.patch(api.budgets.update.path, async (req, res) => {
    try {
      const input = api.budgets.update.input.parse(req.body);
      const updated = await storage.updateBudget(Number(req.params.id), input);
      res.status(200).json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.delete(api.budgets.delete.path, async (req, res) => {
    await storage.deleteBudget(Number(req.params.id));
    res.status(204).end();
  });

  app.get(api.creditcards.list.path, async (req, res) => {
    const data = await storage.getCreditCards();
    res.json(data);
  });

  app.get(api.creditcards.transactions.path, async (req, res) => {
    const data = await storage.getCreditCardTransactions();
    res.json(data);
  });

  app.get(api.creditcards.payments.path, async (_req, res) => {
    const data = await storage.getCardPayments();
    res.json(data);
  });

  app.post("/api/creditcards/:id/pay", async (req, res) => {
    try {
      const cardId = Number(req.params.id);
      const amount = Number(req.body.amount);
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Amount must be greater than 0" });
      }
      const created = await storage.createCardPayment({
        cardId,
        amount,
        paidAt: req.body.paidAt ? new Date(req.body.paidAt) : new Date(),
        note: req.body.note || null,
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({ message: "Failed to record payment" });
    }
  });

  app.get(api.goals.list.path, async (_req, res) => {
    const data = await storage.getGoals();
    res.json(data);
  });

  app.post(api.goals.create.path, async (req, res) => {
    try {
      const input = api.goals.create.input.parse({
        ...req.body,
        deadline: req.body.deadline ? new Date(req.body.deadline) : undefined,
      });
      const created = await storage.createGoal(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res
          .status(400)
          .json({
            message: err.errors[0].message,
            field: err.errors[0].path.join("."),
          });
      }
      throw err;
    }
  });

  app.patch(api.goals.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const updated = await storage.updateGoal(id, req.body);
      res.status(200).json(updated);
    } catch (err) {
      res.status(500).json({ message: "Failed to update goal" });
    }
  });

  app.delete(api.goals.delete.path, async (req, res) => {
    await storage.deleteGoal(Number(req.params.id));
    res.status(204).end();
  });

  app.post(api.auth.login.path, async (req, res) => {
    const data = { expiry: new Date(Date.now() + 60 * 60 * 1000) };
    res.json(data);
  });

  return httpServer;
}
