"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api-url";

type MealEntry = {
  memberId: string;
  name: string;
  email: string;
  lunchCount: number;
  dinnerCount: number;
};
type MealsResponse = { date?: string; entries?: MealEntry[]; message?: string | string[] };

function errorText(message: MealsResponse["message"]) {
  return Array.isArray(message) ? message.join(" ") : message ?? "The request could not be completed.";
}

export function DailyMealTable() {
  const [date, setDate] = useState("");
  const [entries, setEntries] = useState<MealEntry[]>([]);
  const [counts, setCounts] = useState<Record<string, { lunch: string; dinner: string }>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!date) return;

    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setMessage("");
      try {
        const response = await fetch(
          `${apiUrl}/meals/daily?date=${encodeURIComponent(date)}`,
          { credentials: "include", signal: controller.signal },
        );
        const result = (await response.json()) as MealsResponse;
        if (!response.ok || !result.entries) {
          throw new Error(errorText(result.message));
        }
        setEntries(result.entries);
        setCounts(
          Object.fromEntries(
            result.entries.map((entry) => [
              entry.memberId,
              { lunch: String(entry.lunchCount), dinner: String(entry.dinnerCount) },
            ]),
          ),
        );
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Unable to load daily meals.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [date]);

  async function saveMeals() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${apiUrl}/meals/daily`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          entries: entries.map((entry) => ({
            memberId: entry.memberId,
            lunchCount: Number(counts[entry.memberId]?.lunch ?? 0),
            dinnerCount: Number(counts[entry.memberId]?.dinner ?? 0),
          })),
        }),
      });
      const result = (await response.json()) as MealsResponse;
      if (!response.ok || !result.entries) {
        throw new Error(errorText(result.message));
      }
      setEntries(result.entries);
      setMessage("Daily meals saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save daily meals.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-4 overflow-hidden rounded-[22px] border border-[#ebe5eb] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#f0ecf0] p-4 sm:p-5">
        <div>
          <h2 className="font-bold">Daily meal count</h2>
          <p className="mt-1 text-xs text-[#817b85]">Record lunch and dinner for each active member.</p>
        </div>
        <label className="text-xs font-semibold text-[#60586a]">
          Date
          <input
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="ml-2 rounded-lg border border-[#e5dfe6] px-2.5 py-2 text-sm"
          />
        </label>
      </div>
      {!date ? (
        <p className="p-5 text-sm text-[#817b85]">Choose a date to enter meal counts.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-xs text-[#85808a]">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3 text-center">Lunch</th>
                  <th className="px-5 py-3 text-center">Dinner</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.memberId} className="border-t border-[#f0ecf0]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold">{entry.name}</p>
                      <p className="mt-0.5 text-xs text-[#817b85]">{entry.email}</p>
                    </td>
                    {(["lunch", "dinner"] as const).map((meal) => (
                      <td key={meal} className="px-5 py-3.5 text-center">
                        <label className="sr-only" htmlFor={`${meal}-${entry.memberId}`}>
                          {entry.name} {meal} count
                        </label>
                        <input
                          id={`${meal}-${entry.memberId}`}
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          inputMode="numeric"
                          value={counts[entry.memberId]?.[meal] ?? "0"}
                          onChange={(event) => {
                            const value = event.target.value;
                            if (/^\d{0,3}$/.test(value) && Number(value) <= 100) {
                              setCounts((current) => ({
                                ...current,
                                [entry.memberId]: {
                                  lunch: current[entry.memberId]?.lunch ?? "0",
                                  dinner: current[entry.memberId]?.dinner ?? "0",
                                  [meal]: value,
                                },
                              }));
                              setMessage("");
                            }
                          }}
                          className="w-20 rounded-lg border border-[#e5dfe6] px-2 py-2 text-center outline-none focus:border-[#16865a]"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
                {!loading && entries.length === 0 && (
                  <tr><td colSpan={3} className="px-5 py-7 text-center text-[#817b85]">No active members found.</td></tr>
                )}
                {loading && (
                  <tr><td colSpan={3} className="px-5 py-7 text-center text-[#817b85]">Loading meal records...</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-[#f0ecf0] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p aria-live="polite" className="text-xs text-[#817b85]">{message}</p>
            <button
              type="button"
              onClick={saveMeals}
              disabled={loading || saving || entries.length === 0}
              className="rounded-lg bg-[#20232c] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save daily meals"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
