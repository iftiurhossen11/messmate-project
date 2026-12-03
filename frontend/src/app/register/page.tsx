import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { AuthForm } from "@/components/auth-form";

export default function Register() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1fr]">
      <div className="flex flex-col justify-between bg-[#17231d] p-8 text-white lg:p-12">
        <BrandLogo textClassName="text-xl text-white" />
        <div className="mx-auto hidden max-w-md lg:block"><p className="text-4xl font-bold leading-tight">Create your mess. Invite your members.</p><p className="mt-5 text-[#b8c5bd]">A calmer, more transparent month starts today.</p></div>
        <p className="hidden text-xs text-[#839087] lg:block">© 2026 MessMate</p>
      </div>
      <div className="grid place-items-center px-6 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-bold">Create account</h1><p className="mt-2 text-sm text-[#738078]">Set up your MessMate workspace</p>
          <AuthForm mode="register" />
          <p className="mt-6 text-center text-sm text-[#738078]">Already have an account? <Link href="/login" className="font-bold text-[#16a36a]">Sign in</Link></p>
        </div>
      </div>
    </main>
  );
}
