import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { SummaryCards } from "@/components/summary-cards";
import { TransactionList } from "@/components/transaction-list";
import { useBudgets } from "@/hooks/use-budgets";
import { format, subMonths } from "date-fns";
import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { useTransactions } from "@/hooks/use-transactions";
import { AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Transaction } from "@shared/schema";

function filterByMonth(transactions: Transaction[], month: string) {
  return transactions.filter((t) => {
    const d =
      typeof t.date === "string" ? t.date : new Date(t.date).toISOString();
    return d.startsWith(month);
  });
}

function getMonthLabel(month: string) {
  const [year, m] = month.split("-");
  return format(new Date(parseInt(year), parseInt(m) - 1, 1), "MMMM yyyy");
}

const CAT_COLORS = [
  "#6366f1",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];
function MonthComparisonChart({
  curr,
  prev,
  currLabel,
  prevLabel,
}: {
  curr: Transaction[];
  prev: Transaction[];
  currLabel: string;
  prevLabel: string;
}) {
  const data = useMemo(() => {
    const sumByCategory = (txs: Transaction[]) =>
      txs.reduce(
        (acc, t) => {
          if (t.type === "expense" || t.type === "loan_payment") {
            const cat = t.category?.toLowerCase() || "other";
            acc[cat] = (acc[cat] || 0) + t.amount;
          }
          return acc;
        },
        {} as Record<string, number>,
      );

    const currMap = sumByCategory(curr);
    const prevMap = sumByCategory(prev);

    const allCats = Array.from(
      new Set([...Object.keys(currMap), ...Object.keys(prevMap)]),
    );

    return allCats.map((cat) => ({
      category: cat[0].toUpperCase() + cat.slice(1),
      [currLabel]: parseFloat((currMap[cat] || 0).toFixed(2)),
      [prevLabel]: parseFloat((prevMap[cat] || 0).toFixed(2)),
    }));
  }, [curr, prev, currLabel, prevLabel]);

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Month vs Month Expenses</CardTitle>
          <CardDescription>No expense data to compare</CardDescription>
        </CardHeader>
        <CardContent className="h-[240px] flex items-center justify-center text-muted-foreground text-sm">
          Add transactions to see the comparison
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Month vs Month Expenses</CardTitle>
        <CardDescription>
          {prevLabel} vs {currLabel} — by category
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 5, right: 10, left: -8, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="hsl(var(--border))"
              />
              <XAxis
                dataKey="category"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `${formatCurrency(v / 1000)}k`}
              />
              <Tooltip
                cursor={false}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderRadius: "8px",
                  border: "1px solid hsl(var(--border))",
                }}
                formatter={(v: number) => [`${formatCurrency(v)}`, undefined]}
              />
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
              <Bar
                dataKey={prevLabel}
                fill="hsl(var(--muted-foreground)/0.4)"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey={currLabel}
                fill="hsl(var(--destructive))"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function BudgetExpense({
  budgets,
  transactions,
}: {
  budgets: any[];
  transactions: Transaction[];
}) {
  if (!budgets || budgets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Budget Wise Expenses</CardTitle>
          <CardDescription>No budget to compare</CardDescription>
        </CardHeader>

        <CardContent className="h-[240px] flex items-center justify-center text-muted-foreground text-sm">
          Add budgets to see category spending
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Budget Wise Expenses</CardTitle>
        <CardDescription>Expenses made across category</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {budgets.map((budget, i) => {
          const spent = transactions
            .filter(
              (t) =>
                (t.type === "expense" || t.type === "loan_payment") &&
                t.category?.toLowerCase() === budget.category.toLowerCase(),
            )
            .reduce((sum, t) => sum + t.amount, 0);

          const progress = (spent / budget.amount) * 100;

          return (
            <div key={budget.id}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-foreground">
                  {budget.description}
                </span>

                <span className="text-muted-foreground">
                  {formatCurrency(spent)} / {formatCurrency(budget.amount)}{" "}
                  <span className="text-xs">({progress.toFixed(0)}%)</span>
                </span>
              </div>

              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${progress}%`,
                    backgroundColor: CAT_COLORS[i % CAT_COLORS.length],
                  }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const thisMonth = format(new Date(), "yyyy-MM");
  const [selectedMonth, setSelectedMonth] = useState(thisMonth);

  const prevMonthDate = subMonths(
    new Date(
      parseInt(selectedMonth.split("-")[0]),
      parseInt(selectedMonth.split("-")[1]) - 1,
      1,
    ),
    1,
  );
  const prevMonth = format(prevMonthDate, "yyyy-MM");

  const { data: transactions = [], isLoading, error } = useTransactions();
  const { data: budgets = [] } = useBudgets(selectedMonth);

  const monthTransactions = useMemo(
    () => filterByMonth(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const prevMonthTransactions = useMemo(
    () => filterByMonth(transactions, prevMonth),
    [transactions, prevMonth],
  );

  function stepMonth(dir: -1 | 1) {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setSelectedMonth(format(d, "yyyy-MM"));
  }

  if (error) {
    return (
      <Layout>
        <Alert variant="destructive" className="mt-8 rounded-xl">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load transactions. Make sure your database is connected
            and seeded.
            {error instanceof Error && (
              <span className="block mt-2 font-mono text-xs">
                {error.message}
              </span>
            )}
          </AlertDescription>
        </Alert>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Dashboard
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Here is an overview of your finances.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Month Selector */}
            <div className="flex items-center gap-1 bg-muted/60 rounded-xl px-2 py-1 border border-border">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => stepMonth(-1)}
                data-testid="button-prev-month"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <input
                type="month"
                value={selectedMonth}
                max={thisMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-sm font-medium text-foreground outline-none cursor-pointer w-[130px] text-center"
                data-testid="input-month-selector"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => stepMonth(1)}
                disabled={selectedMonth >= thisMonth}
                data-testid="button-next-month"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <AddTransactionDialog />
          </div>
        </div>

        <SummaryCards transactions={monthTransactions} isLoading={isLoading} />

        {/* Month vs Month comparison chart */}
        <MonthComparisonChart
          curr={monthTransactions}
          prev={prevMonthTransactions}
          currLabel={getMonthLabel(selectedMonth)}
          prevLabel={getMonthLabel(prevMonth)}
        />

        {/* Budget Section */}
        <BudgetExpense budgets={budgets} transactions={monthTransactions} />

        <TransactionList
          transactions={monthTransactions}
          isLoading={isLoading}
        />
      </div>
    </Layout>
  );
}
