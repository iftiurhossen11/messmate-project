import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { AuthForm } from "@/components/auth-form";

export default function Login() {
  return (
    <main className="grid min-h-screen place-items-center bg-white px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <BrandLogo iconSize={40} />
        </div>
        <div className="rounded-lg border border-[#e2e7e3] bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-[#17231d]">Log in</h1>
          <AuthForm mode="login" />
        </div>
        <p className="mt-5 text-center text-sm text-[#657168]">
          Don&apos;t have an account? <Link href="/register" className="font-semibold text-[#16865a] hover:underline">Sign up</Link>
        </p>
      </div>
    </main>
  );
}
