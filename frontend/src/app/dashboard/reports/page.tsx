"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { Download, Printer } from "lucide-react";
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

const subscribeToClock = () => () => {};
const getCurrentMonthIndex = () => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};
const getServerMonthIndex = () => -1;

function messageFrom(error: ApiError) {
  return Array.isArray(error.message)
    ? error.message.join(" ")
    : (error.message ?? "Unable to load report.");
}

function taka(paisa: number) {
  return `৳${(paisa / 100).toLocaleString("en-BD")}`;
}

export default function Reports() {
  const currentMonthIndex = useSyncExternalStore(
    subscribeToClock,
    getCurrentMonthIndex,
    getServerMonthIndex,
  );
  const [monthOffset, setMonthOffset] = useState(0);
  const [reportState, setReportState] = useState<{
    monthIndex: number;
    report: Report;
  } | null>(null);
  const [errorState, setErrorState] = useState<{
    monthIndex: number;
    message: string;
  } | null>(null);
  const [exporting, setExporting] = useState(false);
  const selectedMonthIndex = currentMonthIndex + monthOffset;
  const year = Math.floor(selectedMonthIndex / 12);
  const month = (selectedMonthIndex % 12) + 1;
  const report =
    reportState?.monthIndex === selectedMonthIndex ? reportState.report : null;
  const error =
    errorState?.monthIndex === selectedMonthIndex ? errorState.message : "";
  const loading = currentMonthIndex < 0 || (!report && !error);

  useEffect(() => {
    if (currentMonthIndex < 0) return;

    const controller = new AbortController();
    fetch(`${apiUrl}/reports/monthly?year=${year}&month=${month}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(messageFrom(result as ApiError));
        return result as Report;
      })
      .then((result) => {
        setReportState({ monthIndex: selectedMonthIndex, report: result });
        setErrorState(null);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setErrorState({
            monthIndex: selectedMonthIndex,
            message:
              reason instanceof Error
                ? reason.message
                : "Unable to load report.",
          });
        }
      });
    return () => controller.abort();
  }, [currentMonthIndex, month, selectedMonthIndex, year]);

  const periodLabel = new Date(year, month - 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const isCurrentPeriod = selectedMonthIndex === currentMonthIndex;

  function changeMonth(offset: number) {
    setErrorState(null);
    setMonthOffset((current) => (offset === 0 ? 0 : current + offset));
  }

  async function downloadCsv(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    setExporting(true);
    try {
      const response = await fetch(
        `${apiUrl}/reports/monthly.csv?year=${year}&month=${month}`,
        { credentials: "include" },
      );
      if (!response.ok) {
        const result = await response.json();
        throw new Error(messageFrom(result as ApiError));
      }

      const file = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = file;
      link.download = `messmate-report-${year}-${String(month).padStart(2, "0")}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(file), 1000);
    } catch (reason) {
      setErrorState({
        monthIndex: selectedMonthIndex,
        message:
          reason instanceof Error
            ? reason.message
            : "Unable to download report.",
      });
    } finally {
      setExporting(false);
    }
  }

  if (currentMonthIndex < 0) {
    return <p className="p-5 text-sm text-[#818e86]">Loading report...</p>;
  }

  return (
    <div className="messmate-report p-5 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[#818e86]">Statements and balances</p>
          <h1 className="mt-1 text-3xl font-bold">Monthly report</h1>
          <p className="mt-2 text-sm text-[#818e86]">{periodLabel}</p>
        </div>
        <div className="messmate-report-actions flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            disabled={loading}
            className="rounded-lg border border-[#e5ebe7] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Previous month
          </button>
          <button
            type="button"
            onClick={() => changeMonth(0)}
            disabled={loading || isCurrentPeriod}
            className="rounded-lg border border-[#e5ebe7] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"
          >
            This month
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            disabled={loading || exporting || !report}
            className="inline-flex items-center gap-2 rounded-lg bg-[#16865a] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Download size={16} />
            {exporting ? "Preparing CSV..." : "Download CSV"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={loading || !report}
            className="inline-flex items-center gap-2 rounded-lg border border-[#e5ebe7] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <Printer size={16} />
            Save as PDF
          </button>
        </div>
      </div>
      {report && (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Summary
              label="Meal charges"
              value={taka(report.totals.mealChargesPaisa)}
            />
            <Summary
              label="Deposits"
              value={taka(report.totals.depositsPaisa)}
            />
            <Summary
              label="Expenses"
              value={taka(report.totals.expensesPaisa)}
            />
            <Summary
              label="Current balance"
              value={taka(report.totals.balancePaisa)}
            />
          </div>
          <section className="mt-5 overflow-hidden rounded-2xl border border-[#e5ebe7] bg-white">
            <div className="border-b border-[#edf1ee] p-5">
              <h2 className="font-bold">Member balances</h2>
              <p className="mt-1 text-sm text-[#818e86]">
                Outstanding dues: {taka(report.totals.outstandingDuesPaisa)}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-[#8b978f]">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Meal charges</th>
                    <th className="px-5 py-4">Deposits</th>
                    <th className="px-5 py-4">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {report.members.map((member) => (
                    <tr
                      key={member.memberId}
                      className="border-t border-[#edf1ee]"
                    >
                      <td className="px-5 py-4 font-semibold">{member.name}</td>
                      <td className="px-5 py-4">
                        {taka(member.mealChargePaisa)}
                      </td>
                      <td className="px-5 py-4">
                        {taka(member.depositsPaisa)}
                      </td>
                      <td className="px-5 py-4 font-bold text-[#c86b52]">
                        {taka(member.duePaisa)}
                      </td>
                    </tr>
                  ))}
                  {report.members.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-8 text-center text-[#818e86]"
                      >
                        No meal charges recorded for this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
      {loading && (
        <p className="mt-6 text-sm text-[#818e86]">Loading report...</p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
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
