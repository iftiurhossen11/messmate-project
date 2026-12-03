import Link from "next/link";
import {
  BarChart3,
  House,
  UtensilsCrossed,
  Users,
  WalletCards,
} from "lucide-react";
import { DashboardSession } from "@/components/dashboard-session";
import { WorkspaceHeader } from "@/components/workspace-header";

const navigation = [
  [House, "Home", "/dashboard"],
  [UtensilsCrossed, "Meals", "/dashboard/meals"],
  [Users, "Members", "/dashboard/members"],
  [WalletCards, "Deposits", "/dashboard/deposits"],
  [BarChart3, "Reports", "/dashboard/reports"],
] as const;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#f7f4f7] pb-24 text-[#202127]">
      <DashboardSession>
        <WorkspaceHeader />
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
          {children}
        </div>
      </DashboardSession>

      <nav
        aria-label="Dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e8e2e8] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <div className="mx-auto flex max-w-3xl items-stretch justify-around px-1">
          {navigation.map(([Icon, label, href]) => (
            <Link
              key={label}
              href={href}
              className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[#77737c] transition-colors hover:text-[#16865a]"
            >
              <Icon size={19} strokeWidth={1.8} />
              <span className="truncate text-[10px] font-medium sm:text-[11px]">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </main>
  );
}
