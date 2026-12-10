"use client";

import { UserRole } from "@/libs/types";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/students", label: "Enrolment" },
  { href: "/fees", label: "Fees & Payments" },
  { href: "/assessments", label: "Assessments" },
  { href: "/results", label: "Marksheet" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentRole =
    searchParams.get("role") === "student" ? "student" : "staff";

  function setRole(nextRole: UserRole) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("role", nextRole);
    router.push(`${pathname}?${params.toString()}`);
  }

  function withRole(href: string) {
    return `${href}?role=${currentRole}`;
  }

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link
            href={withRole("/")}
            className="font-semibold tracking-tight text-slate-900"
          >
            SMS Registry
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={withRole(item.href)}
                  className={`rounded-md px-3 py-1.5 transition ${
                    active
                      ? "bg-slate-900 text-white font-medium"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1 rounded-lg border bg-slate-50 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setRole("staff")}
            className={`rounded-md px-2.5 py-1 transition ${
              currentRole === "staff"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Staff View
          </button>
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`rounded-md px-2.5 py-1 transition ${
              currentRole === "student"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Student View
          </button>
        </div>
      </div>
    </header>
  );
}
