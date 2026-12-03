"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowDownLeft, Plus } from "lucide-react";
import { apiUrl } from "@/lib/api-url";

type Member = { id: string; user: { fullName: string } };
type Deposit = {
  id: string;
  amountPaisa: number;
  method: string;
  status: string;
  depositedAt: string;
  member: { user: { fullName: string } };
};
type ApiError = { message?: string | string[] };

function messageFrom(error: ApiError, fallback: string) {
  return Array.isArray(error.message) ? error.message.join(" ") : error.message ?? fallback;
}

export default function Deposits() {
  const [members, setMembers] = useState<Member[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData(signal?: AbortSignal) {
    const [memberResponse, depositResponse] = await Promise.all([
      fetch(`${apiUrl}/members`, { credentials: "include", signal }),
      fetch(`${apiUrl}/deposits`, { credentials: "include", signal }),
    ]);
    const [memberResult, depositResult] = await Promise.all([
      memberResponse.json(),
      depositResponse.json(),
    ]);
    if (!memberResponse.ok) {
      throw new Error(messageFrom(memberResult as ApiError, "Unable to load members."));
    }
    if (!depositResponse.ok) {
      throw new Error(messageFrom(depositResult as ApiError, "Unable to load deposits."));
    }
    setMembers(memberResult as Member[]);
    setDeposits(depositResult as Deposit[]);
    setMemberId((current) => current || (memberResult as Member[])[0]?.id || "");
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        await loadData(controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Unable to load deposits.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const totalPaisa = deposits.reduce((sum, deposit) => sum + deposit.amountPaisa, 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${apiUrl}/deposits`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, amountTaka: Number(amount), method, note }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(messageFrom(result as ApiError, "Unable to record deposit."));
      setAmount("");
      setNote("");
      await loadData();
      setMessage("Deposit recorded.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to record deposit.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 lg:p-8">
      <div>
        <p className="text-sm text-[#818e86]">Payments and credits</p>
        <h1 className="mt-1 text-3xl font-bold">Deposits</h1>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-[#818e86]">Total recorded deposits</p>
          <p className="mt-2 text-2xl font-bold">৳{(totalPaisa / 100).toLocaleString("en-BD")}</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-[#818e86]">Verified</p>
          <p className="mt-2 text-2xl font-bold">৳{(totalPaisa / 100).toLocaleString("en-BD")}</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-[#818e86]">Pending</p>
          <p className="mt-2 text-2xl font-bold">৳0</p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-4">
        <label className="text-sm font-semibold">
          Member
          <select required value={memberId} onChange={(event) => setMemberId(event.target.value)} className="mt-2 w-full rounded-lg border p-2.5">
            {members.map((member) => <option key={member.id} value={member.id}>{member.user.fullName}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Amount (৳)
          <input required min="1" step="1" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-2 w-full rounded-lg border p-2.5" />
        </label>
        <label className="text-sm font-semibold">
          Method
          <select value={method} onChange={(event) => setMethod(event.target.value)} className="mt-2 w-full rounded-lg border p-2.5">
            <option value="CASH">Cash</option><option value="BANK">Bank</option><option value="BKASH">bKash</option><option value="NAGAD">Nagad</option>
          </select>
        </label>
        <div className="flex items-end">
          <button disabled={saving || loading || members.length === 0} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16a36a] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
            <Plus size={17} />{saving ? "Saving..." : "Record deposit"}
          </button>
        </div>
        <label className="text-sm font-semibold sm:col-span-4">
          Note (optional)
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} className="mt-2 w-full rounded-lg border p-2.5" />
        </label>
        <p role="status" aria-live="polite" className="text-sm text-[#818e86] sm:col-span-4">{message}</p>
      </form>
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#e5ebe7] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-[#8b978f]"><tr><th className="px-5 py-4">Member</th><th className="px-5 py-4">Date</th><th className="px-5 py-4">Amount</th><th className="px-5 py-4">Method</th><th className="px-5 py-4">Status</th></tr></thead>
          <tbody>
            {deposits.map((deposit) => (
              <tr key={deposit.id} className="border-t">
                <td className="px-5 py-4 font-bold"><ArrowDownLeft size={16} className="mr-2 inline text-[#16a36a]" />{deposit.member.user.fullName}</td>
                <td className="px-5 py-4">{new Date(deposit.depositedAt).toLocaleDateString()}</td>
                <td className="px-5 py-4 font-bold">৳{(deposit.amountPaisa / 100).toLocaleString("en-BD")}</td>
                <td className="px-5 py-4">{deposit.method}</td>
                <td className="px-5 py-4">{deposit.status.toLowerCase()}</td>
              </tr>
            ))}
            {!loading && deposits.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-[#818e86]">No deposits recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
