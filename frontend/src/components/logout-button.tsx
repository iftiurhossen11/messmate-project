"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { apiUrl } from "@/lib/api-url";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function logout() {
    setBusy(true);
    setErrorMessage("");
    try {
      const response = await fetch(`${apiUrl}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`Logout failed with status ${response.status}.`);
      }
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Unable to log out of MessMate.", error);
      setErrorMessage("Logout failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={logout}
        disabled={busy}
        className="flex items-center gap-2 rounded-lg border border-[#e7e1e8] bg-white px-3 py-2 text-sm font-medium text-[#514a56] hover:bg-[#f7f4f7] disabled:opacity-60"
      >
        <LogOut size={16} />
        <span className="hidden sm:inline">
          {busy ? "Logging out..." : errorMessage ? "Retry logout" : "Log out"}
        </span>
      </button>
      {errorMessage && (
        <span role="alert" className="sr-only">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
