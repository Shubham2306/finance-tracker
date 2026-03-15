import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTransactions } from "@/hooks/use-transactions";
import { useLoan, useUpsertLoan } from "@/hooks/use-loan";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { useState } from "react";
import { cn, getProgressColorR2G } from "@/lib/utils";
import { format, addMonths, differenceInMonths } from "date-fns";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Calendar } from "@/components/ui/calendar";
import {
  Loader2,
  Plus,
  CalendarIcon,
  ArrowUpRight,
  ArrowDownLeft,
  Percent,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLoanSchema, insertTransactionSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { emisPaidAsPerBank } from "@/lib/loan-utils";

export default function LoanPage() {
  const { data: transactions = [], isLoading: loadingTx } = useTransactions();
  const { data: loans = [], isLoading: loadingLoan } = useLoan();
  const upsertLoan = useUpsertLoan();
  const { toast } = useToast();
  const [isUpdateRateOpen, setIsUpdateRateOpen] = useState(false);
  const [isLogPaymentOpen, setIsLogPaymentOpen] = useState(false);
  const [isLogInterestOpen, setIsLogInterestOpen] = useState(false);

  const loan = loans[0];

  const loanForm = useForm({
    resolver: zodResolver(insertLoanSchema),
    defaultValues: loan || {
      name: "Main Loan",
      principalAmount: 0,
      interestRate: "7.5",
      startDate: new Date(),
      termMonths: 240,
    },
  });

  const rateForm = useForm({
    defaultValues: {
      newRate: loan?.interestRate || "7.5",
      effectiveDate: format(new Date(), "yyyy-MM"),
    },
  });

  const paymentForm = useForm({
    resolver: zodResolver(insertTransactionSchema),
    defaultValues: {
      amount: 0,
      description: "Loan Payment",
      type: "loan_payment",
      category: "LoanPayment",
      date: new Date(),
    },
  });

  const interestForm = useForm({
    resolver: zodResolver(insertTransactionSchema),
    defaultValues: {
      amount: 0,
      description: "Interest Charged",
      type: "loan_interest",
      category: "LoanInterest",
      date: new Date(),
    },
  });

  if (loadingTx || loadingLoan) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!loan) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          <h2 className="text-2xl font-bold">No Loan Configured</h2>
          <Button onClick={() => setIsUpdateRateOpen(true)}>Set Up Loan</Button>
          <LoanConfigDialog
            open={isUpdateRateOpen}
            onOpenChange={setIsUpdateRateOpen}
            form={loanForm}
            onSubmit={(data) => {
              upsertLoan.mutate(data);
              setIsUpdateRateOpen(false);
            }}
          />
        </div>
      </Layout>
    );
  }

  // Calculations
  const loanTransactions = transactions.filter(
    (t) => t.category === "LoanPayment" || t.category === "LoanInterest",
  );
  const totalPaid = loanTransactions
    .filter((t) => t.type === "loan_payment")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalInterest = loanTransactions
    .filter((t) => t.type === "loan_interest")
    .reduce((sum, t) => sum + t.amount, 0);

  const currentBalance = loan.principalAmount + totalInterest - totalPaid;
  const annualRate = parseFloat(loan.interestRate) / 100;
  const monthlyRate = annualRate / 12;
  const nextInterest = Math.round(currentBalance * monthlyRate);

  const principalPaid = totalPaid - totalInterest;
  // Percentage Paid
  const percentagePaid =
    loan.principalAmount > 0
      ? Math.min(100, Math.max(0, (principalPaid / loan.principalAmount) * 100))
      : 0;

  // Closure Date Estimation
  // Based on average payment of last 3 months or ideal payment
  const recentPayments = loanTransactions
    .filter((t) => t.type === "loan_payment")
    .slice(0, 3);

  // Repayment Score Calculation
  // Factors: Payment consistency, amount vs ideal, and progress
  const paymentConsistency = Math.min(100, (recentPayments.length / 3) * 100);

  const getScoreColor = (scoreValue: number) => {
    if (scoreValue >= 80) return "text-green-500";
    if (scoreValue >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreLabel = (scoreValue: number) => {
    if (scoreValue >= 80) return "Excellent";
    if (scoreValue >= 50) return "Good";
    return "Needs Attention";
  };

  // Ideal payment calculation (Standard Amortization)

  const P = loan.principalAmount;
  const r = monthlyRate;
  const n = loan.termMonths;
  const idealMonthlyPayment = Math.round(
    (P * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1),
  );

  const avgPayment =
    recentPayments.length > 0
      ? recentPayments.reduce((sum, t) => sum + t.amount, 0) /
        recentPayments.length
      : idealMonthlyPayment;

  const paymentStrength = Math.min(
    100,
    (avgPayment / idealMonthlyPayment) * 100,
  );
  const progressBonus = percentagePaid;
  const repaymentScore = Math.round(
    paymentConsistency * 0.4 + paymentStrength * 0.4 + progressBonus * 0.2,
  );

  const remainingMonths =
    avgPayment > nextInterest
      ? Math.ceil(currentBalance / (avgPayment - nextInterest))
      : Infinity;
  const estimatedClosureDate =
    remainingMonths !== Infinity
      ? addMonths(new Date(), remainingMonths)
      : null;

  // EMI Comparison calculations
  const startDate = new Date(loan.startDate);
  const monthsPassed = Math.max(0, differenceInMonths(new Date(), startDate));
  const bankEMIsRemaining = Math.max(0, loan.termMonths - monthsPassed);
  const yourEMIsRemaining =
    remainingMonths === Infinity ? bankEMIsRemaining : remainingMonths;
  const emisSaved = Math.max(0, bankEMIsRemaining - yourEMIsRemaining);
  const bankEMIsCompleted = emisPaidAsPerBank(currentBalance);
  const emiComparisonData = [
    {
      label: "Completed",
      bank: bankEMIsCompleted,
      you: monthsPassed,
    },
    {
      label: "Remaining",
      bank: loan.termMonths - bankEMIsCompleted,
      you: yourEMIsRemaining,
    },
  ];

  // Chart Data: Cumulative payments vs Ideal
  let balance = loan.principalAmount;
  let idealPrincipalCumulative = loan.principalAmount;

  const chartData = Array.from({ length: monthsPassed + 1 }).map((_, i) => {
    const date = addMonths(startDate, i);
    const dateStr = format(date, "MMM yy");

    // Actual payments
    const actualPaid = transactions
      .filter(
        (t) =>
          t.type === "loan_payment" &&
          t.category === "LoanPayment" &&
          new Date(t.date) <= date,
      )
      .reduce((sum, t) => sum + t.amount, 0);
    const cumulativePayments = transactions
      .filter(
        (t) =>
          t.type === "loan_payment" &&
          t.category === "LoanPayment" &&
          new Date(t.date) <= date,
      )
      .reduce((sum, t) => sum + t.amount, 0);

    const cumulativeInterest = transactions
      .filter(
        (t) =>
          t.type === "loan_interest" &&
          t.category === "LoanInterest" &&
          new Date(t.date) <= date,
      )
      .reduce((sum, t) => sum + t.amount, 0);

    const actualPrincipal = Math.max(
      0,
      loan.principalAmount - (cumulativePayments - cumulativeInterest),
    );

    // Ideal amortization calculation
    if (i > 0) {
      const interest = balance * monthlyRate;
      const principal = 67000 - interest;
      idealPrincipalCumulative -= principal;
      balance -= principal;
    }

    // Monthly interest component (non-cumulative, just for that month)
    // To show "reduction over time", we can calculate interest for that month's balance

    const balanceAtDate =
      loan.principalAmount + cumulativeInterest - actualPaid;
    const principalComponent = Math.max(0, 67000 - balanceAtDate * monthlyRate);

    const monthlyInterest = Math.max(0, 67000 - principalComponent);

    return {
      date: dateStr,
      actual: actualPrincipal,
      ideal: idealPrincipalCumulative,
      principal: principalComponent,
      interestComponent: monthlyInterest,
    };
  });
  const safePercentage = Math.min(100, Math.max(0, percentagePaid));
  const lastEntry = chartData[chartData.length - 1];
  const emiSaved = Math.floor((lastEntry?.ideal - lastEntry?.actual) / 67000);
  const alignmentClass =
    safePercentage < 10
      ? "items-start"
      : safePercentage > 90
        ? "items-end"
        : "items-center";

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Loan Insights
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Monitor your loan health and payments.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsUpdateRateOpen(true)}>
              <Percent className="w-4 h-4 mr-2" />
              Update Rate
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsLogInterestOpen(true)}
            >
              <ArrowUpRight className="w-4 h-4 mr-2 text-destructive" />
              Log Interest
            </Button>
            <Button onClick={() => setIsLogPaymentOpen(true)}>
              <ArrowDownLeft className="w-4 h-4 mr-2" />
              Log Payment
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Current Balance"
            value={`₹${currentBalance.toLocaleString("en-IN")}`}
            description="Remaining principal + interest"
          />
          <StatCard
            title="Interest Rate"
            value={`${loan.interestRate}%`}
            description="Current floating rate"
          />
          <StatCard
            title="Next Interest"
            value={`₹${nextInterest.toLocaleString("en-IN")}`}
            description="Estimated for next month"
          />
          <StatCard
            title="Closure Estimate"
            value={
              estimatedClosureDate
                ? format(estimatedClosureDate, "MMM yyyy")
                : "N/A"
            }
            description={
              remainingMonths !== Infinity
                ? `In ~${remainingMonths} months`
                : "Payment too low"
            }
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2 text-primary">
                <Percent className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Interest Saved
                </span>
              </div>
              <p className="text-2xl font-bold">
                ₹
                {Math.max(
                  0,
                  (((loan.principalAmount * parseFloat(loan.interestRate)) /
                    100) *
                    (loan.termMonths / 12) -
                    totalInterest) /
                    100,
                ).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Vs. original loan term
              </p>
            </CardContent>
          </Card>
          <Card className="bg-green-500/5 border-green-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2 text-green-600">
                <ArrowDownLeft className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Prepayment Impact
                </span>
              </div>
              <p className="text-2xl font-bold">{emiSaved} Months</p>
              <p className="text-xs text-muted-foreground mt-1">
                Saved from total tenure
              </p>
            </CardContent>
          </Card>
          <Card className="bg-orange-500/5 border-orange-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2 text-orange-600">
                <Plus className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Breakeven Status
                </span>
              </div>
              <p className="text-2xl font-bold">
                {percentagePaid >= 50 ? "Achieved" : "Pending"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Principal &gt; Interest Paid
              </p>
            </CardContent>
          </Card>
        </div>

        {/* EMI Comparison Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              EMI Progress: You vs Bank's Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">
                  EMIs Completed
                </p>
                <p className="text-3xl font-bold">{bankEMIsCompleted}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  of {loan.termMonths} total
                </p>
              </div>
              <div className="text-center p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <p className="text-xs text-blue-600 uppercase font-semibold mb-1">
                  Bank Says Remaining
                </p>
                <p className="text-3xl font-bold text-blue-600">
                  {bankEMIsRemaining}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  EMIs at original pace
                </p>
              </div>
              <div className="text-center p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                <p className="text-xs text-green-600 uppercase font-semibold mb-1">
                  Your Remaining
                </p>
                <p className="text-3xl font-bold text-green-600">
                  {yourEMIsRemaining === Infinity ? "N/A" : yourEMIsRemaining}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  at your current pace
                </p>
              </div>
              <div className="text-center p-4 rounded-lg bg-orange-500/10 border border-orange-500/20">
                <p className="text-xs text-orange-600 uppercase font-semibold mb-1">
                  EMIs Saved
                </p>
                <p className="text-3xl font-bold text-orange-600">
                  +{emisSaved}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  ahead of schedule
                </p>
              </div>
            </div>

            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emiComparisonData} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    cursor={false}
                    formatter={(v: number) => `${v} EMIs`}
                  />
                  <Legend />
                  <Bar
                    dataKey="bank"
                    name="Bank Schedule"
                    fill="#93c5fd"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="you"
                    name="Your Pace"
                    fill="#4ade80"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Repayment Journey</CardTitle>
              <div className="text-right">
                <p className="text-xs text-muted-foreground uppercase font-semibold">
                  Repayment Score
                </p>
                <p
                  className={cn(
                    "text-2xl font-bold",
                    getScoreColor(repaymentScore),
                  )}
                >
                  {repaymentScore}/100
                  <span className="text-xs ml-2 font-medium opacity-80">
                    ({getScoreLabel(repaymentScore)})
                  </span>
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="relative pt-8 pb-4 px-4">
                {/* Background Track */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-2 bg-muted rounded-full" />

                {/* Progress Fill */}
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-2 rounded-full transition-all duration-1000"
                  style={{
                    width: `${safePercentage}%`,
                    background: getProgressColorR2G(safePercentage),
                  }}
                />

                {/* Start Marker */}
                <div className="absolute left-0 top-1/2 -translate-y-1/2 flex flex-col items-center">
                  <div className="w-4 h-4 rounded-full bg-primary border-4 border-background" />
                  <span className="text-[10px] mt-1 font-medium text-muted-foreground">
                    Start
                  </span>
                </div>

                {/* Current Marker */}
                <div
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col ${alignmentClass} transition-all duration-1000 z-10`}
                  style={{ left: `${safePercentage}%` }}
                >
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow-lg border-2 border-background">
                    <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  </div>
                  <div className="bg-primary text-primary-foreground text-[10px] px-2 py-0.5 rounded mt-2 font-bold whitespace-nowrap shadow-sm">
                    YOU ARE HERE ({safePercentage.toFixed(1)}%)
                  </div>
                </div>

                {/* End Marker */}
                <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col items-center">
                  <div className="w-4 h-4 rounded-full bg-muted border-4 border-background" />
                  <span className="text-[10px] mt-1 font-medium text-muted-foreground">
                    Freedom
                  </span>
                </div>
              </div>

              <div className="h-[300px] mt-8 py-4">
                <p className="text-sm font-medium mb-4">
                  Payment Progress: Actual vs Ideal
                </p>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) =>
                        `₹${(value / 100000).toFixed(0)}k`
                      }
                    />
                    <Tooltip
                      formatter={(value: number) =>
                        `₹${value.toLocaleString("en-IN")}`
                      }
                    />
                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="actual"
                      stroke={getProgressColorR2G(safePercentage)}
                      name="Actual Outstanding"
                      strokeWidth={3}
                      dot={false}
                    />

                    <Line
                      type="monotone"
                      dataKey="ideal"
                      stroke="hsl(var(--muted-foreground))"
                      name="Ideal Outstanding"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="h-[300px] mt-12 py-4">
                <p className="text-sm font-medium mb-4">
                  Interest Reduction & Principal Growth
                </p>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) =>
                        `₹${(value / 1000).toFixed(0)}k`
                      }
                    />
                    <Tooltip
                      formatter={(value: number) =>
                        `₹${value.toLocaleString("en-IN")}`
                      }
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="interestComponent"
                      stroke="#ef4444"
                      name="Monthly Interest Component"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="principal"
                      stroke="#22c55e"
                      name="Monthly Principal Component"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Health Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Interest Paid
                </p>
                <p className="text-2xl font-bold">
                  ₹{totalInterest.toLocaleString("en-IN")}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Principal Paid
                </p>
                <p className="text-2xl font-bold">
                  ₹{principalPaid.toLocaleString("en-IN")}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Repayment Ratio</p>
                <p className="text-2xl font-bold">
                  {totalPaid > 0
                    ? ((totalPaid / (totalPaid + totalInterest)) * 100).toFixed(
                        1,
                      )
                    : 0}
                  %
                </p>
                <p className="text-xs text-muted-foreground">
                  Percentage of payments going to principal
                </p>
              </div>

              <div className="pt-4 border-t border-border/50">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Efficiency Analysis
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                      Daily Interest Cost
                    </span>
                    <span className="font-medium text-destructive">
                      ₹{(nextInterest / 30).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                      Principal Velocity
                    </span>
                    <span className="font-medium text-green-600">
                      {((principalPaid / totalPaid) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                      Debt-to-Principal
                    </span>
                    <span className="font-medium">
                      {(currentBalance / loan.principalAmount).toFixed(2)}x
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <UpdateRateDialog
        open={isUpdateRateOpen}
        onOpenChange={setIsUpdateRateOpen}
        form={rateForm}
        currentRate={loan.interestRate}
        currentBalance={currentBalance}
        avgPayment={avgPayment}
        remainingMonths={remainingMonths}
        onSubmit={(data: { newRate: string; effectiveDate: string }) => {
          upsertLoan.mutate({
            ...loan,
            interestRate: data.newRate,
          });
          setIsUpdateRateOpen(false);
          toast({
            title: "Interest rate updated",
            description: `New rate of ${data.newRate}% effective from ${data.effectiveDate}`,
          });
        }}
      />

      <TransactionDialog
        open={isLogPaymentOpen}
        onOpenChange={setIsLogPaymentOpen}
        form={paymentForm}
        title="Log Loan Payment"
        onSubmit={async (data) => {
          await apiRequest("POST", api.transactions.create.path, data);
          queryClient.invalidateQueries({
            queryKey: [api.transactions.list.path],
          });
          setIsLogPaymentOpen(false);
          toast({ title: "Payment logged" });
        }}
      />

      <TransactionDialog
        open={isLogInterestOpen}
        onOpenChange={setIsLogInterestOpen}
        form={interestForm}
        title="Log Interest Charged"
        onSubmit={async (data) => {
          await apiRequest("POST", api.transactions.create.path, data);
          queryClient.invalidateQueries({
            queryKey: [api.transactions.list.path],
          });
          setIsLogInterestOpen(false);
          toast({ title: "Interest logged" });
        }}
      />
    </Layout>
  );
}

function StatCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}

function UpdateRateDialog({
  open,
  onOpenChange,
  form,
  currentRate,
  currentBalance,
  avgPayment,
  remainingMonths,
  onSubmit,
}: any) {
  const watchedRate = form.watch("newRate");

  const newMonthlyRate = parseFloat(watchedRate || "0") / 100 / 12;
  const newNextInterest = Math.round(currentBalance * newMonthlyRate);
  const newRemainingMonths =
    avgPayment > newNextInterest
      ? Math.ceil(currentBalance / (avgPayment - newNextInterest))
      : Infinity;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Interest Rate</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
              Current rate:{" "}
              <span className="font-semibold text-foreground">
                {currentRate}%
              </span>
            </div>

            <FormField
              control={form.control}
              name="newRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Interest Rate (%)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 8.5"
                      {...field}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="effectiveDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Effective From (Month)</FormLabel>
                  <FormControl>
                    <Input type="month" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />

            {watchedRate && !isNaN(parseFloat(watchedRate)) && (
              <div className="rounded-lg border p-4 space-y-3 bg-muted/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Impact Preview
                </p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">EMIs remaining now</p>
                    <p className="font-bold text-lg">
                      {remainingMonths === Infinity ? "N/A" : remainingMonths}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">EMIs with new rate</p>
                    <p
                      className={cn(
                        "font-bold text-lg",
                        newRemainingMonths < remainingMonths
                          ? "text-green-600"
                          : "text-red-500",
                      )}
                    >
                      {newRemainingMonths === Infinity
                        ? "N/A"
                        : newRemainingMonths}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">
                      Next interest (current)
                    </p>
                    <p className="font-bold">
                      ₹
                      {Math.round(
                        currentBalance * (parseFloat(currentRate) / 100 / 12),
                      ).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Next interest (new)</p>
                    <p
                      className={cn(
                        "font-bold",
                        newNextInterest <
                          Math.round(
                            currentBalance *
                              (parseFloat(currentRate) / 100 / 12),
                          )
                          ? "text-green-600"
                          : "text-red-500",
                      )}
                    >
                      ₹{newNextInterest.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <Button type="submit" className="w-full">
              Apply New Rate
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function LoanConfigDialog({ open, onOpenChange, form, onSubmit }: any) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Configure Loan</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Loan Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="principalAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Initial Principal (cents)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="interestRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Interest Rate (%)</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="termMonths"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Term (Months)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              Save Changes
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function TransactionDialog({ open, onOpenChange, form, title, onSubmit }: any) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (cents)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col justify-end">
                  <FormLabel className="mb-2">Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "pl-3 text-left font-normal rounded-xl bg-muted/50 border-transparent focus:bg-background transition-colors",
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-auto p-0 rounded-2xl"
                      align="start"
                    >
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date > new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              Log Transaction
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
