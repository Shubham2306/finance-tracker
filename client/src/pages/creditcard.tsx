import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { getProgressColorG2R } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import {
  useCreditCards,
  useCreditCardsTransactions,
  useCardPayments,
  useMarkCardPaid,
} from "@/hooks/use-credit-cards";
import { TransactionList } from "@/components/transaction-list";
import { useToast } from "@/hooks/use-toast";

export default function CreditInfo() {
  const { data: cards = [] } = useCreditCards();
  const { data: transactions = [], isLoading } = useCreditCardsTransactions();
  const { data: payments = [] } = useCardPayments();
  const markPaid = useMarkCardPaid();
  const { toast } = useToast();

  const [payDialog, setPayDialog] = useState<{ open: boolean; cardId: number; cardName: string; outstanding: number } | null>(null);
  const [payAmount, setPayAmount] = useState("");

  type CreditCard = {
    id: number;
    name: string;
    description: string;
    creditLimit: number;
    billingDate: number;
  };

  type Transaction = {
    id: number;
    amount: number;
    mode: string | null;
  };

  type Payment = {
    id: number;
    cardId: number;
    amount: number;
    paidAt: string;
  };

  const filteredTransactions = transactions.filter(
    (transaction) => transaction.mode !== "gpay",
  );

  function getBillingCycleStart(billingDate: number): Date {
    const today = new Date();
    if (billingDate > today.getDate()) {
      return new Date(today.getFullYear(), today.getMonth() - 1, billingDate + 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), billingDate + 1);
  }

  function calculateCardOutstanding(cards: CreditCard[], transactions: Transaction[], payments: Payment[]) {
    return cards.map((card) => {
      const spentAmount = transactions
        .filter((t) => t.mode === card.name)
        .reduce((sum, t) => sum + t.amount, 0);

      const cycleStart = getBillingCycleStart(card.billingDate);
      const paidAmount = payments
        .filter((p) => p.cardId === card.id && new Date(p.paidAt) >= cycleStart)
        .reduce((sum, p) => sum + p.amount, 0);

      const outstanding = Math.max(0, spentAmount - paidAmount);

      return {
        ...card,
        outstanding,
        spentAmount,
        paidAmount,
        available: card.creditLimit - outstanding,
      };
    });
  }

  const cardSummary = calculateCardOutstanding(cards, filteredTransactions, payments as Payment[]);

  function openPayDialog(card: { id: number; name: string; description: string; outstanding: number }) {
    setPayAmount("");
    setPayDialog({ open: true, cardId: card.id, cardName: card.description, outstanding: card.outstanding });
  }

  async function handlePay() {
    if (!payDialog) return;
    const rupees = parseFloat(payAmount);
    if (!rupees || rupees <= 0) {
      toast({ title: "Invalid amount", description: "Please enter a valid amount.", variant: "destructive" });
      return;
    }
    const paise = Math.round(rupees * 100);
    await markPaid.mutateAsync({ cardId: payDialog.cardId, amount: paise });
    toast({ title: "Payment recorded", description: `₹${rupees.toLocaleString("en-IN")} payment marked for ${payDialog.cardName}.` });
    setPayDialog(null);
  }

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10">
        {/* Header */}
        <div className="mt-2">
          <h1 className="text-3xl font-bold tracking-tight">Credit Cards</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Track your credit card spending and outstanding balances.
          </p>
        </div>

        {/* Card Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cardSummary.map((card) => {
            const utilization = (card.outstanding / card.creditLimit) * 100;

            return (
              <Card
                key={card.id}
                className={`rounded-2xl shadow-md ${
                  utilization > 100
                    ? "bg-orange-500/5 border-orange-500/20"
                    : "bg-green-500/5 border-green-500/20"
                }`}
              >
                <CardHeader>
                  <CardTitle className="text-lg text-foreground">
                    {card.description}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Limit</span>
                    <span className="font-medium">
                      {formatCurrency(card.creditLimit)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Outstanding</span>
                    <span className="font-medium text-orange-600">
                      {formatCurrency(card.outstanding)}
                    </span>
                  </div>

                  {card.paidAmount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Paid this cycle</span>
                      <span className="font-medium text-green-600">
                        {formatCurrency(card.paidAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Available</span>
                    <span
                      className={`font-medium ${utilization > 100 ? "text-orange-600" : "text-green-600"}`}
                    >
                      {formatCurrency(card.creditLimit - card.outstanding)}
                    </span>
                  </div>

                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${Math.min(utilization, 100)}%`,
                        backgroundColor: getProgressColorG2R(utilization),
                      }}
                    />
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {utilization.toFixed(0)}% credit utilized
                  </p>

                  <Button
                    data-testid={`btn-mark-paid-${card.id}`}
                    variant="outline"
                    size="sm"
                    className="w-full mt-1"
                    onClick={() => openPayDialog(card)}
                    disabled={card.outstanding <= 0}
                  >
                    Mark as Paid
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Transactions Section */}
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Recent Credit Card Transactions</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="text-sm text-muted-foreground">
              <TransactionList
                transactions={filteredTransactions}
                isLoading={isLoading}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pay Dialog */}
      <Dialog open={!!payDialog} onOpenChange={(open) => !open && setPayDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Mark as Paid — {payDialog?.cardName}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Current outstanding</span>
              <span className="font-medium text-orange-600">
                {payDialog ? formatCurrency(payDialog.outstanding) : "—"}
              </span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">Amount paid (₹)</Label>
              <Input
                id="pay-amount"
                data-testid="input-pay-amount"
                type="number"
                min="1"
                placeholder={payDialog ? (payDialog.outstanding / 100).toFixed(0) : "0"}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePay()}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Outstanding will reduce by the amount entered.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialog(null)}>
              Cancel
            </Button>
            <Button
              data-testid="btn-confirm-pay"
              onClick={handlePay}
              disabled={markPaid.isPending}
            >
              {markPaid.isPending ? "Saving…" : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
