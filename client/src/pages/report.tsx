import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { useTransactions } from "@/hooks/use-transactions";
import { useBudgets } from "@/hooks/use-budgets";
import { useGoals } from "@/hooks/use-goals";
import { Transaction } from "@shared/schema";
import { format, subMonths, parseISO, getDaysInMonth, getDate } from "date-fns";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Trophy,
  Flame,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  PiggyBank,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  RadialBarChart,
  RadialBar,
} from "recharts";

// ─── helpers ────────────────────────────────────────────────────────────────

function filterByMonth(txs: Transaction[], month: string) {
  return txs.filter((t) => {
    const d =
      typeof t.date === "string" ? t.date : new Date(t.date).toISOString();
    return d.startsWith(month);
  });
}

function getMonthLabel(month: string) {
  const [y, m] = month.split("-");
  return format(new Date(parseInt(y), parseInt(m) - 1, 1), "MMMM yyyy");
}

function calcMetrics(txs: Transaction[]) {
  const income = txs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const expense = txs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const net = income - expense;
  const savingsRate = income > 0 ? (net / income) * 100 : 0;
  return { income, expense, net, savingsRate };
}

function calcScore(savingsRate: number, budgetScore: number) {
  const srScore = Math.min(40, Math.max(0, (savingsRate / 35) * 40));
  const bdScore = budgetScore * 30;
  const balanceScore = savingsRate >= 0 ? 30 : 0;
  return Math.round(srScore + bdScore + balanceScore);
}

function getGrade(score: number): {
  grade: string;
  color: string;
  bg: string;
  label: string;
} {
  if (score >= 85)
    return {
      grade: "A",
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-500/15 border-green-500/30",
      label: "Excellent",
    };
  if (score >= 70)
    return {
      grade: "B",
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/15 border-blue-500/30",
      label: "Good",
    };
  if (score >= 55)
    return {
      grade: "C",
      color: "text-yellow-600 dark:text-yellow-400",
      bg: "bg-yellow-500/15 border-yellow-500/30",
      label: "Average",
    };
  if (score >= 40)
    return {
      grade: "D",
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-500/15 border-orange-500/30",
      label: "Needs Work",
    };
  return {
    grade: "F",
    color: "text-red-600 dark:text-red-400",
    bg: "bg-red-500/15 border-red-500/30",
    label: "Critical",
  };
}

function getCategoryBreakdown(txs: Transaction[]) {
  const expenses = txs.filter((t) => t.type === "expense");
  const map: Record<string, number> = {};
  expenses.forEach((t) => {
    const cat = t.category || "Other";
    map[cat] = (map[cat] || 0) + t.amount;
  });
  return Object.entries(map)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function getWeeklySpend(txs: Transaction[], month: string) {
  const [y, m] = month.split("-").map(Number);
  const days = getDaysInMonth(new Date(y, m - 1, 1));
  const weeks = [
    { week: "Wk 1", days: [1, 7], expense: 0, income: 0 },
    { week: "Wk 2", days: [8, 14], expense: 0, income: 0 },
    { week: "Wk 3", days: [15, 21], expense: 0, income: 0 },
    { week: "Wk 4", days: [22, days], expense: 0, income: 0 },
  ];
  txs.forEach((t) => {
    const d = typeof t.date === "string" ? parseISO(t.date) : new Date(t.date);
    const day = getDate(d);
    const wk = weeks.find((w) => day >= w.days[0] && day <= w.days[1]);
    if (wk) {
      if (t.type === "expense") wk.expense += t.amount;
      if (t.type === "income") wk.income += t.amount;
    }
  });
  return weeks;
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

// ─── subcomponents ───────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  positive,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: any;
  positive?: boolean | null;
}) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wide mb-1">
              {label}
            </p>
            <p className="text-2xl font-bold text-foreground">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div
            className={cn(
              "p-2 rounded-lg",
              positive === true
                ? "bg-green-500/10"
                : positive === false
                  ? "bg-red-500/10"
                  : "bg-muted",
            )}
          >
            <Icon
              className={cn(
                "w-5 h-5",
                positive === true
                  ? "text-green-600 dark:text-green-400"
                  : positive === false
                    ? "text-red-600 dark:text-red-400"
                    : "text-muted-foreground",
              )}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function InsightItem({
  icon: Icon,
  color,
  text,
}: {
  icon: any;
  color: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className={cn("p-1.5 rounded-lg shrink-0 mt-0.5", color)}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <p className="text-sm text-foreground leading-relaxed">{text}</p>
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export default function ReportPage() {
  const thisMonth = format(new Date(), "yyyy-MM");
  const [selectedMonth, setSelectedMonth] = useState(thisMonth);

  const prevMonth = format(
    subMonths(
      new Date(
        parseInt(selectedMonth.split("-")[0]),
        parseInt(selectedMonth.split("-")[1]) - 1,
        1,
      ),
      1,
    ),
    "yyyy-MM",
  );

  const { data: transactions = [], isLoading } = useTransactions(true);
  const { data: budgets = [] } = useBudgets(selectedMonth);
  const { data: goals = [] } = useGoals();

  const curr = useMemo(
    () => filterByMonth(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const prev = useMemo(
    () => filterByMonth(transactions, prevMonth),
    [transactions, prevMonth],
  );

  const currMetrics = useMemo(() => calcMetrics(curr), [curr]);
  const prevMetrics = useMemo(() => calcMetrics(prev), [prev]);

  const categoryBreakdown = useMemo(() => getCategoryBreakdown(curr), [curr]);
  const weeklyData = useMemo(
    () => getWeeklySpend(curr, selectedMonth),
    [curr, selectedMonth],
  );

  // Budget adherence
  const budgetAdherence = useMemo(() => {
    if (budgets.length === 0) return 1;
    const under = budgets.filter((b) => {
      const spent = curr
        .filter(
          (t) =>
            t.type === "expense" && t.category?.toLowerCase() === b.category,
        )
        .reduce((s, t) => s + t.amount, 0);
      return spent <= b.amount;
    }).length;
    return under / budgets.length;
  }, [budgets, curr]);

  const score = useMemo(
    () => calcScore(currMetrics.savingsRate, budgetAdherence),
    [currMetrics.savingsRate, budgetAdherence],
  );
  const gradeInfo = getGrade(score);

  // Biggest single expense
  const biggestExpense = useMemo(
    () =>
      curr
        .filter((t) => t.type === "expense")
        .sort((a, b) => b.amount - a.amount)[0],
    [curr],
  );

  // Top category
  const topCategory = categoryBreakdown[0];

  // Month-over-month deltas
  const expenseDelta = currMetrics.expense - prevMetrics.expense;
  const incomeDelta = currMetrics.income - prevMetrics.income;

  // Goals activity this month
  const goalsCount = goals.filter((g) => g.savedAmount > 0).length;

  // Build insights
  const insights = useMemo(() => {
    const list: { icon: any; color: string; text: string }[] = [];

    if (currMetrics.savingsRate >= 20)
      list.push({
        icon: Trophy,
        color: "bg-green-500/15 text-green-600 dark:text-green-400",
        text: `Great discipline — you saved ${currMetrics.savingsRate.toFixed(1)}% of your income this month.`,
      });
    else if (currMetrics.savingsRate < 0)
      list.push({
        icon: AlertTriangle,
        color: "bg-red-500/15 text-red-600",
        text: `You spent more than you earned this month. Consider reviewing your expenses.`,
      });
    else
      list.push({
        icon: Lightbulb,
        color: "bg-yellow-500/15 text-yellow-600",
        text: `Your savings rate was ${currMetrics.savingsRate.toFixed(1)}%. Aim for 20%+ for stronger financial health.`,
      });

    if (expenseDelta < 0)
      list.push({
        icon: TrendingDown,
        color: "bg-green-500/15 text-green-600 dark:text-green-400",
        text: `Expenses dropped by ${formatCurrency(Math.abs(expenseDelta))} compared to last month. Keep it up!`,
      });
    else if (expenseDelta > 0 && prevMetrics.expense > 0)
      list.push({
        icon: TrendingUp,
        color: "bg-orange-500/15 text-orange-600",
        text: `Expenses rose by ${formatCurrency(expenseDelta)} compared to ${getMonthLabel(prevMonth)}.`,
      });

    if (topCategory)
      list.push({
        icon: Flame,
        color: "bg-purple-500/15 text-purple-600",
        text: `Your biggest spending category was "${topCategory.name}" at ${formatCurrency(topCategory.amount)}.`,
      });

    if (budgets.length > 0 && budgetAdherence === 1)
      list.push({
        icon: CheckCircle2,
        color: "bg-green-500/15 text-green-600 dark:text-green-400",
        text: `Perfect budget discipline — every category stayed within its limit this month.`,
      });
    else if (budgets.length > 0)
      list.push({
        icon: AlertTriangle,
        color: "bg-orange-500/15 text-orange-600",
        text: `${Math.round((1 - budgetAdherence) * budgets.length)} of your ${budgets.length} budget categories went over the limit.`,
      });

    if (goalsCount > 0)
      list.push({
        icon: PiggyBank,
        color: "bg-blue-500/15 text-blue-600",
        text: `You're actively saving towards ${goalsCount} goal${goalsCount !== 1 ? "s" : ""}. Consistency builds wealth.`,
      });

    return list;
  }, [
    currMetrics,
    prevMetrics,
    expenseDelta,
    topCategory,
    budgets,
    budgetAdherence,
    goalsCount,
    prevMonth,
  ]);

  function stepMonth(dir: -1 | 1) {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setSelectedMonth(format(d, "yyyy-MM"));
  }

  const noData = curr.length === 0;

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Monthly Report
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Your financial scorecard for {getMonthLabel(selectedMonth)}.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-muted/60 rounded-xl px-2 py-1 border border-border">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={() => stepMonth(-1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <input
              type="month"
              value={selectedMonth}
              max={thisMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-sm font-medium text-foreground outline-none cursor-pointer w-[130px] text-center"
              data-testid="input-report-month"
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={() => stepMonth(1)}
              disabled={selectedMonth >= thisMonth}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {noData && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
              <Trophy className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-semibold">
              No data for {getMonthLabel(selectedMonth)}
            </p>
            <p className="text-sm text-muted-foreground">
              Add transactions for this month to generate your report card.
            </p>
          </div>
        ) : (
          <>
            {/* Grade + Score */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className={cn("border-2 text-center", gradeInfo.bg)}>
                <CardContent className="pt-8 pb-6">
                  <p className="text-xs uppercase font-semibold tracking-wider text-muted-foreground mb-3">
                    Overall Grade
                  </p>
                  <p
                    className={cn("text-8xl font-black mb-2", gradeInfo.color)}
                  >
                    {gradeInfo.grade}
                  </p>
                  <p className={cn("text-sm font-semibold", gradeInfo.color)}>
                    {gradeInfo.label}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-700",
                          score >= 85
                            ? "bg-green-500"
                            : score >= 70
                              ? "bg-blue-500"
                              : score >= 55
                                ? "bg-yellow-500"
                                : score >= 40
                                  ? "bg-orange-500"
                                  : "bg-red-500",
                        )}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-foreground">
                      {score}/100
                    </span>
                  </div>
                </CardContent>
              </Card>

              <div className="md:col-span-2 grid grid-cols-2 gap-4">
                <MetricCard
                  label="Total Income"
                  value={formatCurrency(currMetrics.income)}
                  sub={
                    incomeDelta !== 0 && prevMetrics.income > 0
                      ? `${incomeDelta >= 0 ? "+" : ""}${formatCurrency(incomeDelta)} vs last month`
                      : undefined
                  }
                  icon={incomeDelta >= 0 ? ArrowUpRight : ArrowDownRight}
                  positive={incomeDelta >= 0 ? true : false}
                />
                <MetricCard
                  label="Total Expenses"
                  value={formatCurrency(currMetrics.expense)}
                  sub={
                    expenseDelta !== 0 && prevMetrics.expense > 0
                      ? `${expenseDelta >= 0 ? "+" : ""}${formatCurrency(expenseDelta)} vs last month`
                      : undefined
                  }
                  icon={expenseDelta <= 0 ? ArrowDownRight : ArrowUpRight}
                  positive={expenseDelta <= 0 ? true : false}
                />
                <MetricCard
                  label="Net Savings"
                  value={formatCurrency(currMetrics.net)}
                  sub={
                    currMetrics.net < 0
                      ? "Spending exceeded income"
                      : "Positive balance"
                  }
                  icon={currMetrics.net >= 0 ? TrendingUp : TrendingDown}
                  positive={currMetrics.net >= 0 ? true : false}
                />
                <MetricCard
                  label="Savings Rate"
                  value={`${currMetrics.savingsRate.toFixed(1)}%`}
                  sub={
                    currMetrics.savingsRate >= 20
                      ? "Healthy"
                      : currMetrics.savingsRate >= 10
                        ? "Moderate"
                        : "Below target"
                  }
                  icon={
                    currMetrics.savingsRate >= 20
                      ? Trophy
                      : currMetrics.savingsRate >= 0
                        ? Minus
                        : AlertTriangle
                  }
                  positive={
                    currMetrics.savingsRate >= 20
                      ? true
                      : currMetrics.savingsRate >= 0
                        ? null
                        : false
                  }
                />
              </div>
            </div>

            {/* Score breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  label: "Savings Score",
                  value: Math.min(
                    40,
                    Math.round((currMetrics.savingsRate / 35) * 40),
                  ),
                  max: 40,
                  color: "bg-green-500",
                  desc: `${currMetrics.savingsRate.toFixed(1)}% savings rate`,
                },
                {
                  label: "Budget Control",
                  value: Math.round(budgetAdherence * 30),
                  max: 30,
                  color: "bg-blue-500",
                  desc:
                    budgets.length > 0
                      ? `${Math.round(budgetAdherence * budgets.length)}/${budgets.length} categories on track`
                      : "No budgets set",
                },
                {
                  label: "Income Balance",
                  value: currMetrics.net >= 0 ? 30 : 0,
                  max: 30,
                  color: "bg-purple-500",
                  desc:
                    currMetrics.net >= 0
                      ? "Income covers expenses"
                      : "Expenses exceed income",
                },
              ].map((item) => (
                <Card key={item.label} className="border-none shadow-sm">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-sm font-medium text-foreground">
                        {item.label}
                      </p>
                      <span className="text-sm font-bold">
                        {item.value}/{item.max}
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden mb-2">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-700",
                          item.color,
                        )}
                        style={{ width: `${(item.value / item.max) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weekly spending */}
              <Card className="border-none shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Weekly Spending Pattern
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={weeklyData}
                        margin={{ top: 5, right: 10, left: -15, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="hsl(var(--border))"
                        />
                        <XAxis
                          dataKey="week"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 11,
                            fill: "hsl(var(--muted-foreground))",
                          }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 11,
                            fill: "hsl(var(--muted-foreground))",
                          }}
                          tickFormatter={(v) => `₹${v/1000}k`}
                        />
                        <Tooltip
                          cursor={false}
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderRadius: "8px",
                            border: "1px solid hsl(var(--border))",
                          }}
                          formatter={(v: number) => [
                            `${formatCurrency(v)}`,
                            undefined,
                          ]}
                        />
                        <Bar
                          dataKey="income"
                          name="Income"
                          fill="#4ade80"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={32}
                        />
                        <Bar
                          dataKey="expense"
                          name="Expense"
                          fill="#f87171"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={32}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Category breakdown */}
              <Card className="border-none shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Expense by Category
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {categoryBreakdown.length === 0 ? (
                    <div className="h-[220px] flex items-center justify-center text-sm text-muted-foreground">
                      No expenses this month
                    </div>
                  ) : (
                    <div className="space-y-2.5 pt-1">
                      {categoryBreakdown.slice(0, 6).map((cat, i) => {
                        const pct =
                          currMetrics.expense > 0
                            ? (cat.amount / currMetrics.expense) * 100
                            : 0;
                        return (
                          <div key={cat.name}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="font-medium text-foreground">
                                {cat.name}
                              </span>
                              <span className="text-muted-foreground">
                                {formatCurrency(cat.amount)}{" "}
                                <span className="text-xs">
                                  ({pct.toFixed(0)}%)
                                </span>
                              </span>
                            </div>
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor:
                                    CAT_COLORS[i % CAT_COLORS.length],
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Highlights + Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Highlights */}
              <Card className="border-none shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Month Highlights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {biggestExpense && (
                    <div className="flex justify-between items-center p-3 rounded-xl bg-muted/50">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase font-semibold">
                          Biggest Expense
                        </p>
                        <p className="font-semibold text-foreground mt-0.5">
                          {biggestExpense.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {biggestExpense.category}
                        </p>
                      </div>
                      <p className="text-lg font-bold text-red-600 dark:text-red-400">
                        {formatCurrency(biggestExpense.amount)}
                      </p>
                    </div>
                  )}
                  {topCategory && (
                    <div className="flex justify-between items-center p-3 rounded-xl bg-muted/50">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase font-semibold">
                          Top Category
                        </p>
                        <p className="font-semibold text-foreground mt-0.5">
                          {topCategory.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {currMetrics.expense > 0
                            ? (
                                (topCategory.amount / currMetrics.expense) *
                                100
                              ).toFixed(0)
                            : 0}
                          % of total spend
                        </p>
                      </div>
                      <p className="text-lg font-bold text-foreground">
                        {formatCurrency(topCategory.amount)}
                      </p>
                    </div>
                  )}
                  <div className="flex justify-between items-center p-3 rounded-xl bg-muted/50">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-semibold">
                        Transactions
                      </p>
                      <p className="font-semibold text-foreground mt-0.5">
                        {curr.length} total
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {curr.filter((t) => t.type === "income").length} income
                        · {curr.filter((t) => t.type === "expense").length}{" "}
                        expenses
                      </p>
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {curr.length}
                    </p>
                  </div>
                  {budgets.length > 0 && (
                    <div className="flex justify-between items-center p-3 rounded-xl bg-muted/50">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase font-semibold">
                          Budget Adherence
                        </p>
                        <p className="font-semibold text-foreground mt-0.5">
                          {Math.round(budgetAdherence * budgets.length)} of{" "}
                          {budgets.length} on track
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {(budgetAdherence * 100).toFixed(0)}% categories
                          within limit
                        </p>
                      </div>
                      <p
                        className={cn(
                          "text-lg font-bold",
                          budgetAdherence === 1
                            ? "text-green-600"
                            : "text-orange-600",
                        )}
                      >
                        {(budgetAdherence * 100).toFixed(0)}%
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* AI-like insights */}
              <Card className="border-none shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Insights for {getMonthLabel(selectedMonth)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {insights.map((ins, i) => (
                    <InsightItem
                      key={i}
                      icon={ins.icon}
                      color={ins.color}
                      text={ins.text}
                    />
                  ))}
                  {insights.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Add more transactions to get personalized insights.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
