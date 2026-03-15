import { format, parseISO } from "date-fns";
import { Trash2, ArrowUpRight, ArrowDownRight, Tag } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { Transaction } from "@shared/schema";
import { useDeleteTransaction } from "@/hooks/use-transactions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

interface TransactionListProps {
  transactions: Transaction[];
  isLoading: boolean;
}

export function TransactionList({ transactions, isLoading }: TransactionListProps) {
  const deleteMutation = useDeleteTransaction();
  const { toast } = useToast();

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast({
        title: "Transaction deleted",
        description: "The transaction has been permanently removed.",
      });
    } catch (err) {
      toast({
        title: "Failed to delete",
        description: "An error occurred while deleting the transaction.",
        variant: "destructive",
      });
    }
  };

  const formatDate = (date: string | Date) => {
    try {
      return format(typeof date === 'string' ? parseISO(date) : new Date(date), "MMM dd, yyyy");
    } catch {
      return "Invalid date";
    }
  };

  return (
    <Card className="border-none shadow-sm col-span-1 lg:col-span-3 h-full flex flex-col">
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
        <CardDescription>Your latest financial activities</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-muted/50 animate-pulse rounded-md" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed rounded-xl border-border">
            <Tag className="w-8 h-8 mb-2 opacity-50" />
            <p>No transactions yet</p>
            <p className="text-sm opacity-70">Add a new transaction to see it here.</p>
          </div>
        ) : (
          <div className="rounded-xl border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.slice().reverse().map((tx) => (
                  <TableRow key={tx.id} className="group transition-colors">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          tx.type === 'income' 
                            ? 'bg-[hsl(var(--income))]/10 text-[hsl(var(--income))]' 
                            : 'bg-destructive/10 text-destructive'
                        }`}>
                          {tx.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                        </div>
                        {tx.description}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
                        {tx.category}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDate(tx.date)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      <span className={tx.type === 'income' ? 'text-[hsl(var(--income))]' : ''}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10 hover:text-destructive text-muted-foreground h-8 w-8"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this transaction? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => handleDelete(tx.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
