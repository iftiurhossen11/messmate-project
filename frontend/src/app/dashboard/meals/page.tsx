"use client";

import { useState, useSyncExternalStore } from "react";
import { Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { DailyMealTable } from "@/components/daily-meal-table";
import { MealAmountTable } from "@/components/meal-amount-table";

const subscribeToClock = () => () => {};
const getCurrentMonthIndex = () => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};
const getServerMonthIndex = () => -1;

export default function Meals() {
  const currentMonthIndex = useSyncExternalStore(
    subscribeToClock,
    getCurrentMonthIndex,
    getServerMonthIndex,
  );
  const [monthOffset, setMonthOffset] = useState(0);
  const [dailyOpen, setDailyOpen] = useState(false);
  if (currentMonthIndex < 0) {
    return <p className="p-5 text-sm text-[#817b85]">Loading billing period...</p>;
  }
  const selectedMonthIndex = currentMonthIndex + monthOffset;
  const year = Math.floor(selectedMonthIndex / 12);
  const month = (selectedMonthIndex % 12) + 1;
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="p-1 sm:p-2">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#817b85]">Daily meal records</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Meal management</h1>
        </div>
        <button
          type="button"
          onClick={() => setDailyOpen((open) => !open)}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-[#20232c] px-3 py-2.5 text-sm font-semibold text-white sm:px-4 sm:py-3"
        >
          {dailyOpen ? <ChevronLeft size={17} /> : <Plus size={17} />}
          <span className="hidden sm:inline">{dailyOpen ? "Close daily entry" : "Add meals"}</span>
          <span className="sm:hidden">{dailyOpen ? "Close" : "Add"}</span>
        </button>
      </div>

      {dailyOpen && <DailyMealTable />}

      <section className="mt-6 overflow-hidden rounded-[22px] border border-[#ebe5eb] bg-white">
        <div className="flex items-center justify-between border-b border-[#f0ecf0] p-4 sm:p-5">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonthOffset((offset) => offset - 1)}
            className="grid size-9 place-items-center rounded-xl border border-[#e9e3e9] hover:bg-[#f7f4f7]"
          >
            <ChevronLeft size={17} />
          </button>
          <div className="text-center">
            <p className="text-xs text-[#817b85]">Billing period</p>
            <p className="mt-0.5 font-bold">{monthLabel}</p>
          </div>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonthOffset((offset) => offset + 1)}
            className="grid size-9 place-items-center rounded-xl border border-[#e9e3e9] hover:bg-[#f7f4f7]"
          >
            <ChevronRight size={17} />
          </button>
        </div>

        <MealAmountTable year={year} month={month} />
      </section>
    </div>
  );
}
