import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListBudgets, useCreateBudget, useDeleteBudget,
  useListExpenses, useCreateExpense, useDeleteExpense,
  useGetRoiReport,
  useListApps,
  getListBudgetsQueryKey, getListExpensesQueryKey, getGetRoiReportQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Plus, Trash2, DollarSign, TrendingUp } from "lucide-react";

function formatCurrency(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
}

export default function Finance() {
  const queryClient = useQueryClient();
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ appId: "", name: "", category: "development", allocated: "", period: new Date().toISOString().substring(0, 7) });
  const [expenseForm, setExpenseForm] = useState({ appId: "", title: "", amount: "", category: "other", vendor: "", date: new Date().toISOString().substring(0, 10) });

  const { data: budgets, isLoading: loadingBudgets } = useListBudgets();
  const { data: expenses, isLoading: loadingExpenses } = useListExpenses();
  const { data: roi, isLoading: loadingRoi } = useGetRoiReport();
  const { data: apps } = useListApps();

  const createBudget = useCreateBudget();
  const deleteBudget = useDeleteBudget();
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const totalBudget = budgets?.reduce((s, b) => s + b.allocated, 0) ?? 0;
  const totalSpent = budgets?.reduce((s, b) => s + b.spent, 0) ?? 0;
  const totalExpenses = expenses?.reduce((s, e) => s + e.amount, 0) ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Financial Tracking</h1>
          <p className="text-muted-foreground text-sm mt-1">Budgets, expenses, and ROI analysis</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-card-border">
          <CardContent className="p-4">
            <DollarSign className="h-5 w-5 text-blue-500 mb-1" />
            <div className="text-2xl font-bold">{formatCurrency(totalBudget)}</div>
            <div className="text-xs text-muted-foreground">Total Budget Allocated</div>
          </CardContent>
        </Card>
        <Card className="border-card-border">
          <CardContent className="p-4">
            <DollarSign className="h-5 w-5 text-amber-500 mb-1" />
            <div className="text-2xl font-bold">{formatCurrency(totalSpent)}</div>
            <div className="text-xs text-muted-foreground">Budget Spent</div>
          </CardContent>
        </Card>
        <Card className="border-card-border">
          <CardContent className="p-4">
            <TrendingUp className="h-5 w-5 text-emerald-500 mb-1" />
            <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
            <div className="text-xs text-muted-foreground">Total Expenses</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="budgets">
        <TabsList>
          <TabsTrigger value="budgets">Budgets</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="roi">ROI Analysis</TabsTrigger>
        </TabsList>

        {/* Budgets Tab */}
        <TabsContent value="budgets" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setBudgetOpen(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" /> Add Budget
            </Button>
          </div>
          {loadingBudgets ? <Skeleton className="h-48 w-full" /> : (
            <Card className="border-card-border">
              <div className="divide-y divide-border">
                {budgets && budgets.length > 0 ? budgets.map((b) => {
                  const utilization = b.allocated > 0 ? (b.spent / b.allocated) * 100 : 0;
                  return (
                    <div key={b.id} className="px-4 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <div>
                          <span className="text-sm font-medium">{b.name}</span>
                          {b.appName && <span className="text-xs text-muted-foreground ml-2">· {b.appName}</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">{b.period}</span>
                          <span className="text-sm font-semibold">{formatCurrency(b.allocated)}</span>
                          <button onClick={() => deleteBudget.mutate({ id: b.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListBudgetsQueryKey() }) })}>
                            <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                        <span>{b.category}</span>
                        <span>{formatCurrency(b.spent)} of {formatCurrency(b.allocated)} ({utilization.toFixed(0)}%)</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${utilization > 90 ? "bg-red-500" : utilization > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{ width: `${Math.min(100, utilization)}%` }}
                        />
                      </div>
                    </div>
                  );
                }) : (
                  <div className="py-12 text-center text-muted-foreground text-sm">No budgets defined.</div>
                )}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Expenses Tab */}
        <TabsContent value="expenses" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setExpenseOpen(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" /> Add Expense
            </Button>
          </div>
          {loadingExpenses ? <Skeleton className="h-48 w-full" /> : (
            <Card className="border-card-border">
              <div className="divide-y divide-border">
                {expenses && expenses.length > 0 ? expenses.map((e) => (
                  <div key={e.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <div className="text-sm font-medium">{e.title}</div>
                      <div className="text-xs text-muted-foreground flex gap-2">
                        <span>{e.category}</span>
                        {e.vendor && <><span>·</span><span>{e.vendor}</span></>}
                        <span>· {e.date}</span>
                        {e.appName && <><span>·</span><span>{e.appName}</span></>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">{formatCurrency(e.amount)}</span>
                      <button onClick={() => deleteExpense.mutate({ id: e.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() }) })}>
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </button>
                    </div>
                  </div>
                )) : (
                  <div className="py-12 text-center text-muted-foreground text-sm">No expenses recorded.</div>
                )}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* ROI Tab */}
        <TabsContent value="roi" className="mt-4">
          {loadingRoi ? <Skeleton className="h-64 w-full" /> : roi && roi.length > 0 ? (
            <div className="space-y-4">
              <Card className="border-card-border">
                <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">ROI by Application</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={roi} barGap={4}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="appName" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                      <Tooltip formatter={(v: number) => `${v.toFixed(1)}%`} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px" }} />
                      <Bar dataKey="roi" name="ROI %" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {roi.map((item) => (
                  <Card key={item.appId} className="border-card-border">
                    <CardContent className="p-4">
                      <div className="font-semibold text-sm">{item.appName}</div>
                      <div className="text-2xl font-bold mt-1 text-primary">{item.roi.toFixed(1)}%</div>
                      <div className="text-xs text-muted-foreground space-y-0.5 mt-2">
                        <div>Invested: {formatCurrency(item.totalInvested)}</div>
                        <div>Revenue: {formatCurrency(item.totalRevenue)}</div>
                        {item.mrr && <div>MRR: {formatCurrency(item.mrr)}</div>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <Card className="border-card-border">
              <CardContent className="py-12 text-center text-muted-foreground text-sm">No ROI data available.</CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Budget Dialog */}
      <Dialog open={budgetOpen} onOpenChange={setBudgetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Budget</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Application</Label>
              <Select value={budgetForm.appId || "none"} onValueChange={(v) => setBudgetForm({ ...budgetForm, appId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="All apps" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific app</SelectItem>
                  {apps?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Name *</Label><Input placeholder="Q1 Dev Budget" value={budgetForm.name} onChange={(e) => setBudgetForm({ ...budgetForm, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Category</Label>
                <Select value={budgetForm.category} onValueChange={(v) => setBudgetForm({ ...budgetForm, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="infrastructure">Infrastructure</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="operations">Operations</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Period</Label><Input type="month" value={budgetForm.period} onChange={(e) => setBudgetForm({ ...budgetForm, period: e.target.value })} /></div>
            </div>
            <div><Label>Allocated ($) *</Label><Input type="number" placeholder="10000" value={budgetForm.allocated} onChange={(e) => setBudgetForm({ ...budgetForm, allocated: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBudgetOpen(false)}>Cancel</Button>
            <Button disabled={!budgetForm.name || !budgetForm.allocated || createBudget.isPending} onClick={() => {
              createBudget.mutate({ data: { appId: budgetForm.appId ? Number(budgetForm.appId) : null, name: budgetForm.name, category: budgetForm.category, allocated: Number(budgetForm.allocated), period: budgetForm.period } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListBudgetsQueryKey() }); setBudgetOpen(false); }
              });
            }}>
              {createBudget.isPending ? "Adding..." : "Add Budget"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Expense Dialog */}
      <Dialog open={expenseOpen} onOpenChange={setExpenseOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Application</Label>
              <Select value={expenseForm.appId || "none"} onValueChange={(v) => setExpenseForm({ ...expenseForm, appId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select app" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific app</SelectItem>
                  {apps?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Title *</Label><Input placeholder="AWS hosting invoice" value={expenseForm.title} onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Amount ($) *</Label><Input type="number" placeholder="500" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} /></div>
              <div><Label>Category</Label>
                <Select value={expenseForm.category} onValueChange={(v) => setExpenseForm({ ...expenseForm, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="infrastructure">Infrastructure</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="operations">Operations</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Vendor</Label><Input placeholder="AWS, Vercel..." value={expenseForm.vendor} onChange={(e) => setExpenseForm({ ...expenseForm, vendor: e.target.value })} /></div>
              <div><Label>Date</Label><Input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpenseOpen(false)}>Cancel</Button>
            <Button disabled={!expenseForm.title || !expenseForm.amount || createExpense.isPending} onClick={() => {
              createExpense.mutate({ data: { appId: expenseForm.appId ? Number(expenseForm.appId) : null, title: expenseForm.title, amount: Number(expenseForm.amount), category: expenseForm.category, vendor: expenseForm.vendor || null, date: expenseForm.date } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() }); setExpenseOpen(false); }
              });
            }}>
              {createExpense.isPending ? "Adding..." : "Add Expense"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
