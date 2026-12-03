import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-[#202923]">
      <header className="border-b border-[#e8ece9]">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <BrandLogo iconSize={34} textClassName="text-lg text-[#202923]" />
          <div className="flex items-center gap-4 text-sm">
            <Link href="/login" className="font-medium hover:text-[#16865a]">
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#16865a] px-4 py-2.5 font-semibold text-white hover:bg-[#11734c]"
            >
              Create account
            </Link>
          </div>
        </nav>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-65px)] max-w-6xl flex-col items-center justify-center px-5 py-20 text-center">
        <BrandLogo iconSize={64} textClassName="text-3xl text-[#202923] sm:text-4xl" />
        <h1 className="mt-8 text-3xl font-bold tracking-tight sm:text-5xl">
          Manage your mess in one place.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-[#657168]">
          Keep meals, payments and shared expenses organized with MessMate.
        </p>
        <Link
          href="/register"
          className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#16865a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#11734c]"
        >
          Get started <ArrowRight size={16} />
        </Link>
      </section>
    </main>
  );
}
