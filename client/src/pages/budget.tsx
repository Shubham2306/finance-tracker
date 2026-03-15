import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  useBudgets,
  useCreateBudget,
  useDeleteBudget,
} from "@/hooks/use-budgets";
import { format } from "date-fns";
import { Loader2, Trash2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertBudgetSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["food", "grocery", "travel", "home", "misc"];
const CATEGORIES_SELECTION = {
  food: {
    name: "Food",
    value: "food",
  },
  grocery: {
    name: "Grocery",
    value: "grocery",
  },
  travel: {
    name: "Travel",
    value: "travel",
  },
  home: {
    name: "Home",
    value: "home",
  },
  misc: {
    name: "Misc",
    value: "misc",
  },
};

export default function BudgetPage() {
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(
    format(new Date(), "yyyy-MM"),
  );

  const { data: budgets = [], isLoading } = useBudgets(selectedMonth);

  const createBudget = useCreateBudget();
  const deleteBudget = useDeleteBudget();

  const form = useForm({
    resolver: zodResolver(insertBudgetSchema),
    defaultValues: {
      category: "food",
      amount: 0,
      month: selectedMonth,
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    createBudget.mutate(data, {
      onSuccess: () => {
        toast({ title: "Budget created successfully" });
        setIsDialogOpen(false);
        form.reset({ category: "food", amount: 0, month: selectedMonth });
      },
    });
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Budget Tracker
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Set and monitor your monthly spending limits.
            </p>
          </div>

          <Button onClick={() => setIsDialogOpen(true)}>+ Add Budget</Button>
        </div>

        {/* Month selector */}
        <div className="flex gap-2">
          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-48"
          />
        </div>

        {/* Category cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
          {CATEGORIES.map((category) => {
            const budget = budgets.find(
              (b) => b.category.toLowerCase() === category.toLowerCase(),
            );

            return (
              <Card key={budget?.description}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium capitalize">
                    {budget?.description}
                  </CardTitle>

                  {budget && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        deleteBudget.mutate(budget.id, {
                          onSuccess: () =>
                            toast({ title: "Budget deleted successfully" }),
                        })
                      }
                      disabled={deleteBudget.isPending}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </CardHeader>

                <CardContent>
                  {budget ? (
                    <>
                      <div className="text-2xl font-bold">
                        ₹{budget.amount.toLocaleString("en-IN")}
                      </div>

                      <p className="text-xs text-muted-foreground mt-1">
                        Set for {format(new Date(budget.month), "MMMM yyyy")}
                      </p>
                    </>
                  ) : (
                    <div className="text-muted-foreground text-sm">
                      No budget set for this month
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* All budgets list */}
        <Card>
          <CardHeader>
            <CardTitle>All Budgets</CardTitle>
          </CardHeader>

          <CardContent>
            {budgets.length === 0 ? (
              <p className="text-muted-foreground">No budgets created yet.</p>
            ) : (
              <div className="space-y-4">
                {budgets.map((budget) => (
                  <div
                    key={budget.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium capitalize">
                        {budget.description}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {format(new Date(budget.month), "MMMM yyyy")}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-lg font-bold">
                        ₹{budget.amount.toLocaleString("en-IN")}
                      </span>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteBudget.mutate(budget.id)}
                        disabled={deleteBudget.isPending}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <BudgetDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        form={form}
        onSubmit={handleSubmit}
        isLoading={createBudget.isPending}
      />
    </Layout>
  );
}

function BudgetDialog({ open, onOpenChange, form, onSubmit, isLoading }: any) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Budget</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>

                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>

                      <SelectContent>
                        {CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {CATEGORIES_SELECTION[cat].name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (₹)</FormLabel>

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
              name="month"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Month</FormLabel>

                  <FormControl>
                    <Input type="month" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Creating..." : "Create Budget"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
