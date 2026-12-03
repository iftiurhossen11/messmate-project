"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api-url";

type MealAmountTableProps = { year: number; month: number };

type ChargeEntry = {
  memberId: string;
  name: string;
  email: string;
  amountPaisa: number | null;
};
type ChargesResponse = { entries: ChargeEntry[]; message?: string | string[] };

function getErrorMessage(message: ChargesResponse["message"]) {
  if (Array.isArray(message)) return message.join(" ");
  return message ?? "The request could not be completed.";
}

export function MealAmountTable({ year, month }: MealAmountTableProps) {
  const [entries, setEntries] = useState<ChargeEntry[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadCharges() {
      try {
        const response = await fetch(
          `${apiUrl}/meals/monthly-charges?year=${year}&month=${month}`,
          { credentials: "include", signal: controller.signal },
        );
        const result = (await response.json()) as ChargesResponse;
        if (!response.ok) throw new Error(getErrorMessage(result.message));

        setEntries(result.entries);
        setAmounts(
          Object.fromEntries(
            result.entries
              .filter((entry) => entry.amountPaisa !== null)
              .map((entry) => [entry.memberId, String(entry.amountPaisa! / 100)]),
          ),
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Unable to load monthly meal charges.", error);
        setMessage(
          error instanceof Error ? error.message : "Unable to load meal charges.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCharges();
    return () => controller.abort();
  }, [year, month]);

  const total = Object.values(amounts).reduce((sum, value) => {
    const amount = Number.parseInt(value, 10);
    return sum + (Number.isSafeInteger(amount) && amount > 0 ? amount : 0);
  }, 0);

  async function saveAmounts() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${apiUrl}/meals/monthly-charges`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          month,
          entries: entries.map((entry) => ({
            memberId: entry.memberId,
            amountTaka: Number(amounts[entry.memberId] || 0),
          })),
        }),
      });
      const result = (await response.json()) as ChargesResponse;
      if (!response.ok) throw new Error(getErrorMessage(result.message));

      setEntries(result.entries);
      setMessage("Meal amounts saved.");
    } catch (error) {
      console.error("Unable to save monthly meal charges.", error);
      setMessage(
        error instanceof Error ? error.message : "Unable to save meal charges.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0ecf0] bg-[#fbf9fb] px-4 py-3 sm:px-5">
        <div>
          <p className="text-sm font-semibold">Member-wise meal amount</p>
          <p className="mt-0.5 text-xs text-[#817b85]">
            Enter each member&apos;s total meal charge in taka.
          </p>
        </div>
        <p className="rounded-full bg-[#f0ebf1] px-3 py-1.5 text-xs font-semibold text-[#514a56]">
          Total: ৳{total.toLocaleString("en-BD")}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] text-left text-sm">
          <thead className="bg-white text-xs text-[#85808a]">
            <tr>
              <th className="px-5 py-3 font-medium">Member</th>
              <th className="px-5 py-3 text-right font-medium">Amount (৳)</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.memberId} className="border-t border-[#f0ecf0]">
                <td className="px-5 py-3.5 font-semibold">
                  <span className="mr-3 inline-grid size-9 place-items-center rounded-full bg-[#f1edf2] text-xs font-bold text-[#514a56]">
                    {entry.name[0]?.toUpperCase() ?? "M"}
                  </span>
                  {entry.name}
                  <span className="mt-0.5 block pl-12 text-xs font-normal text-[#817b85]">
                    {entry.email}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <label className="sr-only" htmlFor={`meal-amount-${entry.memberId}`}>
                    {entry.name} meal amount in taka
                  </label>
                  <input
                    id={`meal-amount-${entry.memberId}`}
                    type="number"
                    min="0"
                    max="9999999"
                    step="1"
                    inputMode="numeric"
                    placeholder="Enter amount"
                    value={amounts[entry.memberId] ?? ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (/^\d{0,7}$/.test(value)) {
                        setAmounts((current) => ({
                          ...current,
                          [entry.memberId]: value,
                        }));
                        setMessage("");
                      }
                    }}
                    className="w-32 rounded-lg border border-[#e5dfe6] bg-white px-3 py-2 text-right text-sm outline-none placeholder:text-xs placeholder:text-[#aaa4ad] focus:border-[#16865a] focus:ring-2 focus:ring-[#16865a]/10"
                  />
                </td>
              </tr>
            ))}
            {!loading && entries.length === 0 && (
              <tr className="border-t border-[#f0ecf0]">
                <td colSpan={2} className="px-5 py-8 text-center text-sm text-[#817b85]">
                  No active members found in this mess.
                </td>
              </tr>
            )}
            {loading && (
              <tr className="border-t border-[#f0ecf0]">
                <td colSpan={2} className="px-5 py-8 text-center text-sm text-[#817b85]">
                  Loading members...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-3 border-t border-[#f0ecf0] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p aria-live="polite" className="text-xs text-[#817b85]">
          {message || "Amounts start blank. Total updates as you enter each member's amount."}
        </p>
        <button
          type="button"
          onClick={saveAmounts}
          disabled={loading || saving || entries.length === 0}
          className="rounded-lg bg-[#20232c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#30333e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save amounts"}
        </button>
      </div>
    </>
  );
}
