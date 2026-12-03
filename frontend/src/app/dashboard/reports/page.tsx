"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api-url";

type Report = {
  year: number;
  month: number;
  totals: {
    mealChargesPaisa: number;
    depositsPaisa: number;
    expensesPaisa: number;
    balancePaisa: number;
    outstandingDuesPaisa: number;
  };
  members: {
    memberId: string;
    name: string;
    mealChargePaisa: number;
    depositsPaisa: number;
    duePaisa: number;
  }[];
};
type ApiError = { message?: string | string[] };

function messageFrom(error: ApiError) {
  return Array.isArray(error.message) ? error.message.join(" ") : error.message ?? "Unable to load report.";
}

function taka(paisa: number) {
  return `৳${(paisa / 100).toLocaleString("en-BD")}`;
}

export default function Reports() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const now = new Date();
    fetch(`${apiUrl}/reports/monthly?year=${now.getFullYear()}&month=${now.getMonth() + 1}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(messageFrom(result as ApiError));
        setReport(result as Report);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Unable to load report.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const period = report
    ? new Date(report.year, report.month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "";

  return (
    <div className="p-5 lg:p-8">
      <div>
        <p className="text-sm text-[#818e86]">Statements and balances</p>
        <h1 className="mt-1 text-3xl font-bold">Monthly report</h1>
      </div>
      {report && (
        <>
          <p className="mt-6 text-sm text-[#818e86]">{period}</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Summary label="Meal charges" value={taka(report.totals.mealChargesPaisa)} />
            <Summary label="Deposits" value={taka(report.totals.depositsPaisa)} />
            <Summary label="Expenses" value={taka(report.totals.expensesPaisa)} />
            <Summary label="Current balance" value={taka(report.totals.balancePaisa)} />
          </div>
          <section className="mt-5 overflow-hidden rounded-2xl border border-[#e5ebe7] bg-white">
            <div className="border-b border-[#edf1ee] p-5">
              <h2 className="font-bold">Member balances</h2>
              <p className="mt-1 text-sm text-[#818e86]">Outstanding dues: {taka(report.totals.outstandingDuesPaisa)}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-[#8b978f]"><tr><th className="px-5 py-4">Member</th><th className="px-5 py-4">Meal charges</th><th className="px-5 py-4">Deposits</th><th className="px-5 py-4">Due</th></tr></thead>
                <tbody>
                  {report.members.map((member) => (
                    <tr key={member.memberId} className="border-t border-[#edf1ee]">
                      <td className="px-5 py-4 font-semibold">{member.name}</td>
                      <td className="px-5 py-4">{taka(member.mealChargePaisa)}</td>
                      <td className="px-5 py-4">{taka(member.depositsPaisa)}</td>
                      <td className="px-5 py-4 font-bold text-[#c86b52]">{taka(member.duePaisa)}</td>
                    </tr>
                  ))}
                  {report.members.length === 0 && <tr><td colSpan={4} className="px-5 py-8 text-center text-[#818e86]">No meal charges recorded for this period.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {loading && <p className="mt-6 text-sm text-[#818e86]">Loading report...</p>}
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#e5ebe7] bg-white p-5">
      <p className="text-sm text-[#818e86]">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
