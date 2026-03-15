import { ArrowUpRight, ArrowDownRight, IndianRupee, TrendingUp, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { Transaction } from "@shared/schema";
import { useMemo } from "react";

interface SummaryCardsProps {
  transactions: Transaction[];
  isLoading: boolean;
}

export function SummaryCards({ transactions, isLoading }: SummaryCardsProps) {
  const { totalBalance, totalIncome, totalExpenses } = useMemo(() => {
    return transactions.reduce(
      (acc, curr) => {
        if (curr.type === "income") {
          acc.totalIncome += curr.amount;
          acc.totalBalance += curr.amount;
        } else {
          acc.totalExpenses += curr.amount;
          acc.totalBalance -= curr.amount;
        }
        return acc;
      },
      { totalBalance: 0, totalIncome: 0, totalExpenses: 0 }
    );
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="grid gap-6 grid-cols-1 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="h-20" />
            <CardContent className="h-16" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-6 grid-cols-1 md:grid-cols-3">
      {/* Total Balance Card */}
      <Card className="border-none shadow-sm hover-elevate overflow-hidden relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent z-0 pointer-events-none" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Balance</CardTitle>
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
            <IndianRupee className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
            {formatCurrency(totalBalance)}
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center">
            <Activity className="w-3 h-3 mr-1" /> Updated just now
          </p>
        </CardContent>
      </Card>

      {/* Total Income Card */}
      <Card className="border-none shadow-sm hover-elevate overflow-hidden relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--income))]/5 to-transparent z-0 pointer-events-none" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
          <div className="w-8 h-8 rounded-full bg-[hsl(var(--income))]/10 flex items-center justify-center text-[hsl(var(--income))] group-hover:scale-110 transition-transform">
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
            {formatCurrency(totalIncome)}
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center text-[hsl(var(--income))]">
            <TrendingUp className="w-3 h-3 mr-1" /> +2.5% from last month
          </p>
        </CardContent>
      </Card>

      {/* Total Expenses Card */}
      <Card className="border-none shadow-sm hover-elevate overflow-hidden relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-destructive/5 to-transparent z-0 pointer-events-none" />
        <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle>
          <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center text-destructive group-hover:scale-110 transition-transform">
            <ArrowDownRight className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground">
            {formatCurrency(totalExpenses)}
          </div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center text-destructive">
            <TrendingUp className="w-3 h-3 mr-1 rotate-180" /> +4.1% from last month
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
