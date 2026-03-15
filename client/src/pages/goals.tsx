import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useGoals,
  useCreateGoal,
  useUpdateGoal,
  useDeleteGoal,
} from "@/hooks/use-goals";
import { useCreateTransaction } from "@/hooks/use-transactions";
import { Goal } from "@shared/schema";
import {
  format,
  differenceInDays,
  differenceInMonths,
  isPast,
  parseISO,
} from "date-fns";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { cn, getProgressColorR2G } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Target,
  Plus,
  Trash2,
  PiggyBank,
  CalendarClock,
  CheckCircle2,
  TrendingUp,
  Pencil,
} from "lucide-react";

const COLORS = [
  {
    label: "Blue",
    value: "blue",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    bar: "bg-blue-500",
    text: "text-blue-600 dark:text-blue-400",
  },
  {
    label: "Green",
    value: "green",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    bar: "bg-green-500",
    text: "text-green-600 dark:text-green-400",
  },
  {
    label: "Purple",
    value: "purple",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
    bar: "bg-purple-500",
    text: "text-purple-600 dark:text-purple-400",
  },
  {
    label: "Orange",
    value: "orange",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    bar: "bg-orange-500",
    text: "text-orange-600 dark:text-orange-400",
  },
  {
    label: "Pink",
    value: "pink",
    bg: "bg-pink-500/10",
    border: "border-pink-500/30",
    bar: "bg-pink-500",
    text: "text-pink-600 dark:text-pink-400",
  },
];

function getColor(value: string) {
  return COLORS.find((c) => c.value === value) ?? COLORS[0];
}

function getDurationLabel(deadline: string | Date) {
  const d = typeof deadline === "string" ? parseISO(deadline) : deadline;
  const today = new Date();
  if (isPast(d)) return { label: "Overdue", urgent: true };
  const days = differenceInDays(d, today);
  if (days <= 30)
    return {
      label: `${days} day${days !== 1 ? "s" : ""} left`,
      urgent: days <= 7,
    };
  const months = differenceInMonths(d, today);
  if (months < 12)
    return {
      label: `${months} month${months !== 1 ? "s" : ""} left`,
      urgent: false,
    };
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return {
    label:
      rem > 0
        ? `${years}y ${rem}m left`
        : `${years} year${years !== 1 ? "s" : ""} left`,
    urgent: false,
  };
}

interface GoalFormData {
  name: string;
  targetAmount: string;
  savedAmount: string;
  deadline: string;
  color: string;
}

function GoalFormDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
  title,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: GoalFormData;
  onSubmit: (data: GoalFormData) => void;
  title: string;
  isPending: boolean;
}) {
  const [form, setForm] = useState<GoalFormData>(
    initial ?? {
      name: "",
      targetAmount: "",
      savedAmount: "0",
      deadline: "",
      color: "blue",
    },
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label>Goal Name</Label>
            <Input
              placeholder="e.g. Emergency Fund, Vacation, New Laptop"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              data-testid="input-goal-name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Target Amount (₹)</Label>
              <Input
                type="number"
                min="1"
                placeholder="100000"
                value={form.targetAmount}
                onChange={(e) =>
                  setForm({ ...form, targetAmount: e.target.value })
                }
                required
                data-testid="input-goal-target"
              />
            </div>
            <div className="space-y-1">
              <Label>Already Saved (₹)</Label>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={form.savedAmount}
                onChange={(e) =>
                  setForm({ ...form, savedAmount: e.target.value })
                }
                data-testid="input-goal-saved"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Target Deadline</Label>
            <Input
              type="date"
              value={form.deadline}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              required
              data-testid="input-goal-deadline"
            />
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  onClick={() => setForm({ ...form, color: c.value })}
                  className={cn(
                    "w-8 h-8 rounded-full transition-all border-2",
                    c.bar,
                    form.color === c.value
                      ? "border-foreground scale-110"
                      : "border-transparent opacity-60",
                  )}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isPending}
            data-testid="button-submit-goal"
          >
            {isPending ? "Saving..." : title}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddSavingsDialog({
  open,
  onOpenChange,
  goal,
  onSubmit,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  goal: Goal;
  onSubmit: (amount: number, addToTransaction: boolean) => void;
  isPending: boolean;
}) {
  const [amount, setAmount] = useState("");
  const [addToTransaction, setAddToTransaction] = useState(false);
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(Math.round(parseFloat(amount)), addToTransaction);
    setAmount("");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Savings to "{goal.name}"</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="bg-muted/50 rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Still needed</span>
              <span className="font-semibold">
                ₹{remaining.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-muted-foreground">Currently saved</span>
              <span className="font-semibold">
                {formatCurrency(goal.savedAmount)}
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Amount to Add (₹)</Label>
            <Input
              type="number"
              min="1"
              step="0.01"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              autoFocus
              data-testid="input-add-savings"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="mark-complete"
              checked={addToTransaction}
              onCheckedChange={(v) => setAddToTransaction(!!v)}
            />
            <Label htmlFor="mark-complete" className="text-sm cursor-pointer">
              Add to Transaction
            </Label>
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={isPending}
            data-testid="button-confirm-savings"
          >
            {isPending ? "Saving..." : "Add Savings"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GoalCard({
  goal,
  onAddSavings,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  onAddSavings: (goal: Goal) => void;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}) {
  const color = getColor(goal.color);
  const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
  const isCompleted = goal.savedAmount >= goal.targetAmount;
  const deadline =
    typeof goal.deadline === "string" ? parseISO(goal.deadline) : goal.deadline;
  const { label: durationLabel, urgent } = getDurationLabel(deadline);

  return (
    <Card
      className={cn(
        "border transition-all",
        color.bg,
        color.border,
        isCompleted && "opacity-80",
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {isCompleted ? (
              <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
            ) : (
              <Target className={cn("w-5 h-5 shrink-0", color.text)} />
            )}
            <CardTitle className="text-base leading-tight">
              {goal.name}
            </CardTitle>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => onEdit(goal)}
              data-testid={`button-edit-goal-${goal.id}`}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(goal)}
              data-testid={`button-delete-goal-${goal.id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Amounts */}
        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Saved</p>
            <p className={cn("text-2xl font-bold", color.text)}>
              {formatCurrency(goal.savedAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground mb-0.5">Target</p>
            <p className="text-lg font-semibold text-foreground">
              {formatCurrency(goal.targetAmount)}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>{progress.toFixed(1)}% complete</span>
            <span>
              {formatCurrency(
                Math.max(0, goal.targetAmount - goal.savedAmount),
              )}{" "}
              to go
            </span>
          </div>
          <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                isCompleted ? "bg-green-500" : color.bar,
              )}
              style={{
                width: `${progress}%`,
                backgroundColor: getProgressColorR2G(progress),
              }}
            />
          </div>
        </div>

        {/* Duration */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarClock className="w-4 h-4" />
            <span>Due {format(deadline, "dd MMM yyyy")}</span>
          </div>
          <span
            className={cn(
              "font-semibold text-xs px-2 py-0.5 rounded-full",
              isCompleted
                ? "bg-green-500/20 text-green-600 dark:text-green-400"
                : urgent
                  ? "bg-red-500/20 text-red-600 dark:text-red-400"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {isCompleted ? "Completed!" : durationLabel}
          </span>
        </div>

        {!isCompleted && (
          <Button
            className="w-full"
            size="sm"
            onClick={() => onAddSavings(goal)}
            data-testid={`button-add-savings-${goal.id}`}
          >
            <PiggyBank className="w-4 h-4 mr-2" />
            Add Savings
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function GoalsPage() {
  const { data: goals = [], isLoading } = useGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const createTransaction = useCreateTransaction();
  const { toast } = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [savingsGoal, setSavingsGoal] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSaved = goals.reduce((s, g) => s + g.savedAmount, 0);
  const completed = goals.filter((g) => g.savedAmount >= g.targetAmount).length;

  function handleCreate(data: GoalFormData) {
    createGoal.mutate(
      {
        name: data.name,
        targetAmount: Math.round(parseFloat(data.targetAmount)),
        savedAmount: Math.round(parseFloat(data.savedAmount || "0")),
        deadline: new Date(data.deadline) as any,
        color: data.color,
        completed: false,
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          toast({
            title: "Goal created!",
            description: `"${data.name}" has been added.`,
          });
        },
      },
    );
  }

  function handleEdit(data: GoalFormData) {
    if (!editGoal) return;
    updateGoal.mutate(
      {
        id: editGoal.id,
        name: data.name,
        targetAmount: Math.round(parseFloat(data.targetAmount) * 100),
        savedAmount: Math.round(parseFloat(data.savedAmount || "0") * 100),
        deadline: new Date(data.deadline) as any,
        color: data.color,
      },
      {
        onSuccess: () => {
          setEditGoal(null);
          toast({ title: "Goal updated!" });
        },
      },
    );
  }

  function handleAddSavings(amount: number, addToTransaction: boolean) {
    if (!savingsGoal) return;
    const goalSnapshot = savingsGoal;
    const newSaved = goalSnapshot.savedAmount + amount;
    const isNowComplete = newSaved >= goalSnapshot.targetAmount;

    updateGoal.mutate(
      { id: goalSnapshot.id, savedAmount: newSaved, completed: isNowComplete },
      {
        onSuccess: () => {
          setSavingsGoal(null);
          toast({
            title: isNowComplete ? "Goal completed! 🎉" : "Savings added!",
            description: isNowComplete
              ? `You've reached your "${goalSnapshot.name}" goal!`
              : `₹${amount.toLocaleString("en-IN")} added to "${goalSnapshot.name}"`,
          });
        },
      },
    );

    if (addToTransaction) {
      createTransaction.mutate({
        amount,
        description: `Savings — ${goalSnapshot.name}`,
        type: "income",
        category: "Saving",
        date: new Date(),
      });
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteGoal.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        toast({ title: "Goal deleted" });
      },
    });
  }

  const activeGoals = goals.filter((g) => g.savedAmount < g.targetAmount);
  const completedGoals = goals.filter((g) => g.savedAmount >= g.targetAmount);

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Savings Goals
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Track your savings targets and milestones.
            </p>
          </div>
          <Button
            onClick={() => setIsCreateOpen(true)}
            data-testid="button-add-goal"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Goal
          </Button>
        </div>

        {/* Summary strip */}
        {goals.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            <Card className="text-center p-4 border-none shadow-sm bg-card">
              <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">
                Total Saved
              </p>
              <p className="text-2xl font-bold text-foreground">
                {formatCurrency(totalSaved)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                of {formatCurrency(totalTarget)}
              </p>
            </Card>
            <Card className="text-center p-4 border-none shadow-sm bg-card">
              <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">
                Overall
              </p>
              <p className="text-2xl font-bold text-foreground">
                {totalTarget > 0
                  ? ((totalSaved / totalTarget) * 100).toFixed(0)
                  : 0}
                %
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">progress</p>
            </Card>
            <Card className="text-center p-4 border-none shadow-sm bg-card">
              <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">
                Completed
              </p>
              <p className="text-2xl font-bold text-green-600">{completed}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                of {goals.length} goals
              </p>
            </Card>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && goals.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
              <TrendingUp className="w-8 h-8 text-muted-foreground" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">
                No goals yet
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Create your first savings goal to get started.
              </p>
            </div>
            <Button
              onClick={() => setIsCreateOpen(true)}
              data-testid="button-add-first-goal"
            >
              <Plus className="w-4 h-4 mr-2" /> Add Your First Goal
            </Button>
          </div>
        )}

        {/* Active goals */}
        {activeGoals.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              In Progress
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {activeGoals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onAddSavings={setSavingsGoal}
                  onEdit={setEditGoal}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          </div>
        )}

        {/* Completed goals */}
        {completedGoals.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Completed
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {completedGoals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onAddSavings={setSavingsGoal}
                  onEdit={setEditGoal}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <GoalFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        title="Create Goal"
        onSubmit={handleCreate}
        isPending={createGoal.isPending}
      />

      {editGoal && (
        <GoalFormDialog
          open={!!editGoal}
          onOpenChange={(v) => !v && setEditGoal(null)}
          title="Edit Goal"
          initial={{
            name: editGoal.name,
            targetAmount: String(editGoal.targetAmount),
            savedAmount: String(editGoal.savedAmount),
            deadline:
              typeof editGoal.deadline === "string"
                ? editGoal.deadline.split("T")[0]
                : editGoal.deadline.toISOString().split("T")[0],
            color: editGoal.color,
          }}
          onSubmit={handleEdit}
          isPending={updateGoal.isPending}
        />
      )}

      {savingsGoal && (
        <AddSavingsDialog
          open={!!savingsGoal}
          onOpenChange={(v) => !v && setSavingsGoal(null)}
          goal={savingsGoal}
          onSubmit={handleAddSavings}
          isPending={updateGoal.isPending}
        />
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this goal?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" will be permanently deleted. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
