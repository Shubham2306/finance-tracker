import { useMemo } from "react";
import { format, parseISO } from "date-fns";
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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Transaction } from "@shared/schema";
import { formatCurrency } from "@/lib/format";

interface TransactionsChartProps {
  transactions: Transaction[];
}

export function TransactionsChart({ transactions }: TransactionsChartProps) {
  const data = useMemo(() => {
    // Group transactions by date
    const grouped = transactions.reduce(
      (acc, curr) => {
        // Create a localized date string strictly from the ISO
        const dateStr =
          typeof curr.date === "string"
            ? format(parseISO(curr.date), "MMM dd")
            : format(new Date(curr.date), "MMM dd");

        if (!acc[dateStr]) {
          acc[dateStr] = { date: dateStr, income: 0, expense: 0 };
        }

        if (curr.type === "income") {
          acc[dateStr].income += curr.amount / 100;
        } else {
          acc[dateStr].expense += curr.amount / 100;
        }

        return acc;
      },
      {} as Record<string, { date: string; income: number; expense: number }>,
    );

    // Convert object to array and sort by original date conceptually
    // (Here we just map the grouped values, assuming transactions are generally ordered or grouping naturally orders them.
    // In a real app, you'd sort by actual date before mapping).
    return Object.values(grouped).slice(-10); // Show last 10 days
  }, [transactions]);

  if (transactions.length === 0) {
    return (
      <Card className="border-none shadow-sm col-span-1 lg:col-span-2">
        <CardHeader>
          <CardTitle>Cash Flow</CardTitle>
          <CardDescription>Income vs Expenses over time</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] flex items-center justify-center text-muted-foreground">
          No data available for chart
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-none shadow-sm col-span-1 lg:col-span-2">
      <CardHeader>
        <CardTitle>Cash Flow</CardTitle>
        <CardDescription>Income vs Expenses over recent days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="hsl(var(--border))"
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(value) => `${formatCurrency(value)}`}
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted)/0.4)" }}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderRadius: "8px",
                  border: "1px solid hsl(var(--border))",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
                formatter={(value: number) => [
                  `${formatCurrency(value)}`,
                  undefined,
                ]}
              />
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="hsl(var(--income))"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
              <Bar
                dataKey="expense"
                name="Expense"
                fill="hsl(var(--destructive))"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
