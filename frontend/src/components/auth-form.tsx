"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/password-input";
import { apiUrl } from "@/lib/api-url";

type AuthFormProps = { mode: "login" | "register" };
type ApiResponse = { message?: string | string[] };

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    try {
      const response = await fetch(`${apiUrl}/auth/${mode}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(" ")
          : result.message;
        setErrorMessage(message ?? "Unable to sign in. Please try again.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      console.error(`Unable to ${mode} to MessMate.`, error);
      setErrorMessage("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {isRegister && (
        <>
          <label className="block text-sm font-semibold text-[#3f4d45]">
            Full name
            <input
              name="fullName"
              type="text"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              className="mt-2 w-full rounded-md border border-[#d5ddd7] px-3 py-2.5 text-sm outline-none focus:border-[#16865a]"
            />
          </label>
          <label className="block text-sm font-semibold text-[#3f4d45]">
            Mess name
            <input
              name="messName"
              type="text"
              required
              minLength={2}
              maxLength={100}
              className="mt-2 w-full rounded-md border border-[#d5ddd7] px-3 py-2.5 text-sm outline-none focus:border-[#16865a]"
            />
          </label>
        </>
      )}
      <label className="block text-sm font-semibold text-[#3f4d45]">
        Email address
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="mt-2 w-full rounded-md border border-[#d5ddd7] px-3 py-2.5 text-sm outline-none focus:border-[#16865a]"
        />
      </label>
      <PasswordInput
        name="password"
        autoComplete={isRegister ? "new-password" : "current-password"}
      />
      {isRegister && (
        <p className="text-xs leading-5 text-[#718078]">
          Use at least 10 characters for your password.
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-[#16865a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#11734c] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Please wait..." : isRegister ? "Create account" : "Log in"}
      </button>
    </form>
  );
}
