"use client";

import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  CircleDollarSign,
  ReceiptText,
  Utensils,
  Users,
  WalletCards,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useDashboardUser } from "@/components/dashboard-session";
import { apiUrl } from "@/lib/api-url";

type Report = {
  year: number;
  month: number;
  totals: {
    balancePaisa: number;
    expensesPaisa: number;
    depositsPaisa: number;
  };
};
type Member = { status: string };
type MealEntry = { lunchCount: number; dinnerCount: number };
type Deposit = {
  id: string;
  amountPaisa: number;
  depositedAt: string;
  member: { user: { fullName: string } };
};
type Expense = {
  id: string;
  description: string;
  category: string;
  amountPaisa: number;
  spentAt: string;
};
type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  amountPaisa: number;
  date: string;
  isDeposit: boolean;
};
type DashboardData = {
  report: Report;
  activeMembers: number;
  lunchCount: number;
  dinnerCount: number;
  activities: ActivityItem[];
  todayLabel: string;
};
type ApiError = { message?: string | string[] };

async function getApiData<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: "include",
    signal,
  });
  const result = await response.json();
  if (!response.ok) {
    const message = (result as ApiError).message;
    throw new Error(Array.isArray(message) ? message.join(" ") : message ?? "Unable to load dashboard.");
  }
  return result as T;
}

function taka(paisa: number) {
  return `৳${(paisa / 100).toLocaleString("en-BD")}`;
}

const shortcuts = [
  {
    label: "Meal records",
    description: "Track today’s meals",
    href: "/dashboard/meals",
    icon: Utensils,
  },
  {
    label: "Members",
    description: "Manage your mess",
    href: "/dashboard/members",
    icon: Users,
  },
  {
    label: "Deposits",
    description: "Record a payment",
    href: "/dashboard/deposits",
    icon: WalletCards,
  },
  {
    label: "Expenses",
    description: "View shared costs",
    href: "/dashboard/expenses",
    icon: ReceiptText,
  },
];

export default function Dashboard() {
  const user = useDashboardUser();
  const firstName = user?.fullName.trim().split(/\s+/)[0] || "there";
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadDashboard() {
      try {
        const now = new Date();
        const monthQuery = `year=${now.getFullYear()}&month=${now.getMonth() + 1}`;
        const date = now.toISOString().slice(0, 10);
        const [report, members, meals, deposits, expenses] = await Promise.all([
          getApiData<Report>(`/reports/monthly?${monthQuery}`, controller.signal),
          getApiData<Member[]>("/members", controller.signal),
          getApiData<{ entries: MealEntry[] }>(`/meals/daily?date=${date}`, controller.signal),
          getApiData<Deposit[]>("/deposits", controller.signal),
          getApiData<Expense[]>("/expenses", controller.signal),
        ]);
        const activities: ActivityItem[] = [
          ...deposits.map((deposit) => ({
            id: `deposit-${deposit.id}`,
            title: "Member deposit",
            detail: deposit.member.user.fullName,
            amountPaisa: deposit.amountPaisa,
            date: deposit.depositedAt,
            isDeposit: true,
          })),
          ...expenses.map((expense) => ({
            id: `expense-${expense.id}`,
            title: expense.description,
            detail: expense.category,
            amountPaisa: expense.amountPaisa,
            date: expense.spentAt,
            isDeposit: false,
          })),
        ].sort((first, second) => Date.parse(second.date) - Date.parse(first.date)).slice(0, 3);

        setData({
          report,
          activeMembers: members.filter((member) => member.status === "ACTIVE").length,
          lunchCount: meals.entries.reduce((sum, entry) => sum + entry.lunchCount, 0),
          dinnerCount: meals.entries.reduce((sum, entry) => sum + entry.dinnerCount, 0),
          activities,
          todayLabel: now.toLocaleDateString("en-US", { month: "long", day: "numeric" }),
        });
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Unable to load dashboard.");
        }
      }
    }

    void loadDashboard();
    return () => controller.abort();
  }, []);

  const periodLabel = data
    ? new Date(data.report.year, data.report.month - 1).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "Loading summary...";
  const todayLabel = data?.todayLabel ?? "Today";

  return (
    <div className="mx-auto max-w-5xl">
      <section className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#817b85]">
            {periodLabel}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[#77737c]">{user?.mess?.name ?? "Your mess"}</p>
        </div>
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e6dfe8] text-base font-bold text-[#45414c]">
          {firstName.charAt(0).toUpperCase()}
        </div>
      </section>

      <section className="relative mt-7 overflow-hidden rounded-[26px] bg-[#20232c] p-6 text-white shadow-[0_16px_38px_rgba(32,35,44,.16)] sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full bg-white/[0.04]" />
        <div className="pointer-events-none absolute -bottom-32 right-20 size-64 rounded-full bg-[#8290a1]/10" />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-white/65">{periodLabel} account summary</p>
              <p className="mt-2 text-4xl font-bold tracking-tight">
                {data ? taka(data.report.totals.balancePaisa) : "—"}
              </p>
              <p className="mt-2 text-sm text-white/65">Current mess balance</p>
            </div>
            <span className="grid size-11 place-items-center rounded-2xl bg-white/10">
              <CircleDollarSign size={22} />
            </span>
          </div>
          <Link
            href="/dashboard/reports"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#20232c] transition-colors hover:bg-[#f1edf2]"
          >
            View monthly report <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#85808a]">
              Quick access
            </p>
            <h2 className="mt-1 text-xl font-bold">Your mess, at a glance</h2>
          </div>
          <Link
            href="/dashboard/reports"
            className="hidden items-center gap-1 text-sm font-semibold text-[#4f4a54] sm:flex"
          >
            All reports <ChevronRight size={16} />
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shortcuts.map(({ label, description, href, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              className="group rounded-[20px] border border-[#ebe5eb] bg-white p-4 transition-transform hover:-translate-y-0.5 hover:border-[#d8cbd9] sm:p-5"
            >
              <span className="grid size-11 place-items-center rounded-[15px] bg-[#f2edf3] text-[#28262e] transition-colors group-hover:bg-[#e9f4ed] group-hover:text-[#16865a]">
                <Icon size={20} strokeWidth={1.8} />
              </span>
              <p className="mt-4 text-sm font-bold">{label}</p>
              <p className="mt-1 text-xs leading-5 text-[#817b85]">{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <div className="rounded-[22px] border border-[#ebe5eb] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold">Today&apos;s meals</h2>
              <p className="mt-1 text-xs text-[#817b85]">{todayLabel} · Meal count</p>
            </div>
            <Link href="/dashboard/meals" aria-label="View meal records" className="grid size-9 place-items-center rounded-full bg-[#f4f0f5]">
              <ChevronRight size={17} />
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#f7f4f7] p-4">
              <div className="flex items-center gap-2 text-[#60586a]"><Utensils size={16}/><span className="text-sm font-medium">Lunch</span></div>
              <p className="mt-3 text-2xl font-bold">{data?.lunchCount ?? "—"} <span className="text-xs font-medium text-[#817b85]">meals</span></p>
            </div>
            <div className="rounded-2xl bg-[#f7f4f7] p-4">
              <div className="flex items-center gap-2 text-[#60586a]"><Utensils size={16}/><span className="text-sm font-medium">Dinner</span></div>
              <p className="mt-3 text-2xl font-bold">{data?.dinnerCount ?? "—"} <span className="text-xs font-medium text-[#817b85]">meals</span></p>
            </div>
          </div>
        </div>

        <div className="rounded-[22px] border border-[#ebe5eb] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold">This month</h2>
              <p className="mt-1 text-xs text-[#817b85]">Mess activity summary</p>
            </div>
            <BarChart3 size={19} className="text-[#77717c]" />
          </div>
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#716c76]">Active members</span>
              <span className="font-bold">{data?.activeMembers ?? "—"}</span>
            </div>
            <div className="h-px bg-[#f0ecf0]" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#716c76]">Total expenses</span>
              <span className="font-bold">{data ? taka(data.report.totals.expensesPaisa) : "—"}</span>
            </div>
            <div className="h-px bg-[#f0ecf0]" />
            <Link href="/dashboard/deposits" className="flex items-center justify-between">
              <span className="text-sm text-[#716c76]">Member deposits</span>
              <span className="flex items-center gap-1 font-bold">{data ? taka(data.report.totals.depositsPaisa) : "—"} <ChevronRight size={15}/></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-[22px] border border-[#ebe5eb] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold">Recent activity</h2>
            <p className="mt-1 text-xs text-[#817b85]">Latest mess transactions</p>
          </div>
          <Link href="/dashboard/expenses" className="text-xs font-semibold text-[#514a56]">View all</Link>
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-3 divide-y divide-[#f0ecf0]">
          {data?.activities.map((item) => {
            const Icon = item.isDeposit ? ArrowDownLeft : ArrowUpRight;
            return (
            <div key={item.id} className="flex items-center gap-3 py-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f3eff4] text-[#57515e]">
                <Icon size={17} strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-[#817b85]">{item.detail} · {new Date(item.date).toLocaleDateString()}</p>
              </div>
              <p className="shrink-0 text-sm font-bold">{taka(item.amountPaisa)}</p>
            </div>
          )})}
          {data?.activities.length === 0 && (
            <p className="py-5 text-sm text-[#817b85]">No transactions recorded yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
