"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, ShoppingBasket, Zap, Wifi, Droplets, Receipt } from "lucide-react";
import { apiUrl } from "@/lib/api-url";

type Expense = {
  id: string;
  category: string;
  description: string;
  amountPaisa: number;
  eligibleForMeals: boolean;
  spentAt: string;
};
type ApiError = { message?: string | string[] };

function messageFrom(error: ApiError, fallback: string) {
  return Array.isArray(error.message) ? error.message.join(" ") : error.message ?? fallback;
}

function categoryIcon(category: string) {
  const normalized = category.toLowerCase();
  if (normalized.includes("grocer") || normalized.includes("shop")) return ShoppingBasket;
  if (normalized.includes("electric") || normalized.includes("util")) return Zap;
  if (normalized.includes("internet")) return Wifi;
  if (normalized.includes("gas") || normalized.includes("water")) return Droplets;
  return Receipt;
}

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [eligibleForMeals, setEligibleForMeals] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadExpenses(signal?: AbortSignal) {
    const response = await fetch(`${apiUrl}/expenses`, { credentials: "include", signal });
    const result = await response.json();
    if (!response.ok || !Array.isArray(result)) {
      throw new Error(messageFrom(result as ApiError, "Unable to load expenses."));
    }
    setExpenses(result as Expense[]);
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        await loadExpenses(controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Unable to load expenses.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const totalPaisa = expenses.reduce((sum, expense) => sum + expense.amountPaisa, 0);
  const mealEligiblePaisa = expenses
    .filter((expense) => expense.eligibleForMeals)
    .reduce((sum, expense) => sum + expense.amountPaisa, 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${apiUrl}/expenses`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          description,
          amountTaka: Number(amount),
          eligibleForMeals,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(messageFrom(result as ApiError, "Unable to record expense."));
      setCategory("");
      setDescription("");
      setAmount("");
      setEligibleForMeals(false);
      await loadExpenses();
      setMessage("Expense recorded.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to record expense.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 lg:p-8">
      <div>
        <p className="text-sm text-[#818e86]">Shared mess costs</p>
        <h1 className="mt-1 text-3xl font-bold">Expenses</h1>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-white p-5"><p className="text-sm text-[#818e86]">Total recorded expenses</p><p className="mt-2 text-2xl font-bold">৳{(totalPaisa / 100).toLocaleString("en-BD")}</p></div>
        <div className="rounded-2xl border bg-white p-5"><p className="text-sm text-[#818e86]">Meal-eligible costs</p><p className="mt-2 text-2xl font-bold">৳{(mealEligiblePaisa / 100).toLocaleString("en-BD")}</p></div>
        <div className="rounded-2xl border bg-white p-5"><p className="text-sm text-[#818e86]">Expense records</p><p className="mt-2 text-2xl font-bold">{expenses.length}</p></div>
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-semibold">Category<input required minLength={2} maxLength={60} value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm font-semibold">Description<input required minLength={2} maxLength={160} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm font-semibold">Amount (৳)<input required type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-2 w-full rounded-lg border p-2.5" /></label>
        <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium"><input type="checkbox" checked={eligibleForMeals} onChange={(event) => setEligibleForMeals(event.target.checked)} />Include in meal cost calculation</label>
        <div className="sm:col-span-2">
          <button disabled={saving || loading} className="flex items-center gap-2 rounded-xl bg-[#16a36a] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Plus size={17} />{saving ? "Saving..." : "Add expense"}</button>
          <p role="status" aria-live="polite" className="mt-3 text-sm text-[#818e86]">{message}</p>
        </div>
      </form>
      <div className="mt-5 rounded-2xl border border-[#e5ebe7] bg-white">
        {expenses.map((expense, index) => {
          const Icon = categoryIcon(expense.category);
          return (
            <div key={expense.id} className={`flex items-center justify-between p-5 ${index ? "border-t border-[#edf1ee]" : ""}`}>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[#f1f6f3] text-[#16865a]"><Icon size={18} /></span>
                <div><p className="font-bold">{expense.description}</p><p className="mt-1 text-xs text-[#929b96]">{expense.category} · {new Date(expense.spentAt).toLocaleDateString()}</p></div>
              </div>
              <p className="font-bold">৳{(expense.amountPaisa / 100).toLocaleString("en-BD")}</p>
            </div>
          );
        })}
        {!loading && expenses.length === 0 && <p className="p-8 text-center text-sm text-[#818e86]">No expenses recorded yet.</p>}
      </div>
    </div>
  );
}
