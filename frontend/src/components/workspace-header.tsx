"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { LogoutButton } from "@/components/logout-button";
import { useDashboardUser } from "@/components/dashboard-session";

export function WorkspaceHeader() {
  const user = useDashboardUser();
  const initial = user?.fullName.trim().charAt(0).toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-20 border-b border-[#ebe6eb] bg-[#fbf9fb]/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5">
        <BrandLogo iconSize={34} textClassName="text-lg text-[#202127]" />
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-[11px] text-[#85818a]">{user?.fullName ?? "Account"}</p>
            <p className="text-sm font-semibold">{user?.mess?.name ?? "Your mess"}</p>
          </div>
          <Link
            href="/dashboard/settings"
            aria-label="Profile and settings"
            className="grid size-10 place-items-center rounded-full bg-[#1f222b] text-sm font-bold text-white"
          >
            {initial}
          </Link>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
