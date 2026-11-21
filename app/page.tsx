"use client";

import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/Navbar";
import { BadgeCheck } from "lucide-react";
import { useSession } from "next-auth/react";

const bundles = [
  { size: "1.5 GB", price: "₵8", network: "MTN" },
  { size: "3 GB", price: "₵14", network: "AirtelTigo" },
  { size: "5 GB", price: "₵22", network: "Telecel" },
  { size: "10 GB", price: "₵38", network: "MTN" },
];

const steps = [
  { title: "Create account", detail: "Sign up with email and phone." },
  { title: "Fund wallet", detail: "Load once, spend anytime." },
  { title: "Buy data instantly", detail: "Pick network, confirm, done." },
];

export default function Home() {
  const { data: session } = useSession();

  return (
    <div className="min-h-screen bg-gray-300 text-slate-900">
      <Navbar />

      {/* Full-width Hero Section with No Border Radius */}
      <section id="home" className="relative w-full overflow-hidden rounded-none min-h-[560px] sm:min-h-[620px] lg:min-h-[680px] flex items-center justify-center text-center px-6 py-20 sm:py-28 shadow-xl">
        {/* Background Image */}
        <Image
          src="/hero.jpg"
          alt="Family enjoying affordable mobile data"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />

        {/* Contrast Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/65 to-slate-950/85 backdrop-blur-[1px]" />

        <div className="relative z-10 space-y-8 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white border border-white/20 backdrop-blur-md shadow-xs">
            Fast • Affordable • Always 
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-7xl drop-shadow-md">
              Buy Affordable  Data  Bundles Instantly
            </h1>
            <p className="mx-auto max-w-2xl text-base sm:text-lg lg:text-xl text-slate-200 font-medium leading-relaxed drop-shadow-sm">
              hubsitedata connects to every major network so you can top-up in
              seconds, keep wallets funded, and never run out of data again.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              href="/dashboard/buy-data"
              className="rounded-full bg-[#162B64] hover:bg-[#162B64]/90 px-8 py-4 font-bold text-white transition hover:translate-y-0.5 shadow-xl border border-white/15 active:scale-95"
            >
              Buy Data Now
            </Link>
            {session ? (
              <Link
                href="/dashboard"
                className="rounded-full bg-white px-8 py-4 text-base font-bold text-slate-900 transition hover:bg-white/90 hover:translate-y-0.5 shadow-xl active:scale-95"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                href="/auth/register"
                className="rounded-full bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-md px-8 py-4  font-bold transition hover:translate-y-0.5 shadow-xl active:scale-95"
              >
                Create Account
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Main Page Content */}
      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 pb-16 pt-12 sm:pt-16 space-y-12">
        {/* How It Works Section */}
        <section className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">How it works</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {steps.map((step, idx) => (
              <div
                key={step.title}
                className="relative rounded-2xl bg-[#162B64] p-6 shadow-md"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-base font-bold text-white">
                  {idx + 1}
                </div>
                <h3 className="text-lg font-bold text-white">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm text-white/80 font-medium leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-black bg-black text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white text-base font-black text-slate-900">
              H
            </span>
            <span className="font-semibold text-white">hubsitedata</span>
          </div>
          <div className="flex flex-wrap gap-4 text-white/80">
            <a href="#features" className="hover:text-white">
              Features
            </a>
            <a href="#pricing" className="hover:text-white">
              Pricing
            </a>
            <Link href="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
            <a href="mailto:help@hubsitedata.africa" className="hover:text-white">
              Support
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
