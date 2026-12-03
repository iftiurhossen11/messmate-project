"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiUrl } from "@/lib/api-url";

type SessionState = "checking" | "ready" | "error";
export type DashboardUser = {
  id: string;
  fullName: string;
  email: string;
  mess: { id: string; name: string; role: string } | null;
};
const DashboardUserContext = createContext<DashboardUser | null>(null);

export function useDashboardUser() {
  return useContext(DashboardUserContext);
}

export function DashboardSession({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<SessionState>("checking");
  const [attempt, setAttempt] = useState(0);
  const [user, setUser] = useState<DashboardUser | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function checkSession() {
      setState("checking");
      try {
        const response = await fetch(`${apiUrl}/auth/me`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) {
          throw new Error(`Session check failed with status ${response.status}.`);
        }
        const result = (await response.json()) as { user: DashboardUser };
        setUser(result.user);
        setState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Unable to verify the MessMate session.", error);
        setState("error");
      }
    }

    void checkSession();
    return () => controller.abort();
  }, [attempt, router]);

  return (
    <DashboardUserContext.Provider value={user}>
      <div className={state === "ready" ? "" : "hidden"}>{children}</div>
      {state === "checking" && (
        <div className="grid min-h-[50vh] place-items-center text-sm text-[#657168]">
          Checking your session...
        </div>
      )}
      {state === "error" && (
        <div className="mx-auto grid min-h-[50vh] max-w-sm content-center justify-items-center gap-3 text-center">
          <p className="font-semibold">Could not verify your session.</p>
          <p className="text-sm text-[#657168]">
            Check that the MessMate API is running, then try again.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="rounded-lg bg-[#16865a] px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      )}
    </DashboardUserContext.Provider>
  );
}
