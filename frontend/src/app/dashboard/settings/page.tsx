"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { useDashboardUser } from "@/components/dashboard-session";
import { apiUrl } from "@/lib/api-url";

type MessProfile = {
  id: string;
  name: string;
  currency: string;
  billingMode: "FIXED" | "VARIABLE";
  memberCount: number;
};
type ApiError = { message?: string | string[] };

function messageFrom(error: ApiError, fallback: string) {
  return Array.isArray(error.message) ? error.message.join(" ") : error.message ?? fallback;
}

export default function Settings() {
  const user = useDashboardUser();
  const [profile, setProfile] = useState<MessProfile | null>(null);
  const [name, setName] = useState("");
  const [billingMode, setBillingMode] = useState<MessProfile["billingMode"]>("FIXED");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadProfile() {
      try {
        const response = await fetch(`${apiUrl}/messes`, {
          credentials: "include",
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(messageFrom(result as ApiError, "Unable to load mess settings."));
        const mess = result as MessProfile;
        setProfile(mess);
        setName(mess.name);
        setBillingMode(mess.billingMode);
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Unable to load mess settings.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadProfile();
    return () => controller.abort();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${apiUrl}/messes`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, billingMode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(messageFrom(result as ApiError, "Unable to save mess settings."));
      const updated = result as MessProfile;
      setProfile(updated);
      setName(updated.name);
      setBillingMode(updated.billingMode);
      setMessage("Mess settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save mess settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 lg:p-8">
      <div>
        <p className="text-sm text-[#818e86]">Workspace preferences</p>
        <h1 className="mt-1 text-3xl font-bold">Settings</h1>
      </div>
      <form onSubmit={save} className="mt-8 max-w-3xl rounded-2xl border border-[#e5ebe7] bg-white p-6">
        <h2 className="font-bold">Mess profile</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-bold">
            Mess name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={100}
              disabled={loading || user?.mess?.role !== "OWNER"}
              className="mt-2 w-full rounded-xl border px-4 py-3 disabled:bg-[#f5f6f5]"
            />
          </label>
          <label className="text-sm font-bold">
            Currency
            <input
              value={profile?.currency === "BDT" ? "Bangladeshi Taka (৳)" : profile?.currency ?? ""}
              readOnly
              className="mt-2 w-full rounded-xl border bg-[#f5f6f5] px-4 py-3"
            />
          </label>
          <label className="text-sm font-bold">
            Billing mode
            <select
              value={billingMode}
              onChange={(event) =>
                setBillingMode(event.target.value === "VARIABLE" ? "VARIABLE" : "FIXED")
              }
              disabled={loading || user?.mess?.role !== "OWNER"}
              className="mt-2 w-full rounded-xl border px-4 py-3 disabled:bg-[#f5f6f5]"
            >
              <option value="FIXED">Fixed meal charges</option>
              <option value="VARIABLE">Variable meal charges</option>
            </select>
          </label>
          <div className="text-sm font-bold">
            Members
            <p className="mt-2 rounded-xl border bg-[#f5f6f5] px-4 py-3 font-normal">
              {profile ? profile.memberCount : loading ? "Loading..." : "Unavailable"}
            </p>
          </div>
        </div>
        {user?.mess?.role === "OWNER" && (
          <button
            type="submit"
            disabled={loading || saving || !profile}
            className="mt-6 flex items-center gap-2 rounded-xl bg-[#16a36a] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            <Save size={16} />{saving ? "Saving..." : "Save changes"}
          </button>
        )}
        {user?.mess?.role !== "OWNER" && (
          <p className="mt-6 text-sm text-[#818e86]">Only the mess owner can change these settings.</p>
        )}
        <p role="status" aria-live="polite" className="mt-4 text-sm text-[#818e86]">{message}</p>
      </form>
    </div>
  );
}
