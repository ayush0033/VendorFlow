import React from "react";
import Link from "next/link";
import { VendorFlowLogo } from "@/components/brand/VendorFlowLogo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="px-6 py-5">
        <Link href="/">
          <VendorFlowLogo />
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
