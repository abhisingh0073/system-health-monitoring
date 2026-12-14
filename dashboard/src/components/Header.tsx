

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  LayoutDashboard,
  Server,
  ArrowRight,
  Bell,
  User,
  Moon,
  Sun,
  LogOut,
  Group,
} from "lucide-react";
// import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { logout } from "@/services/auth.service";

interface HeaderProps {
  isLoggedIn: boolean;
}

const dashboardLinks = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/servers", label: "Servers", icon: Server },
  { href: "/groups", label: "Groups", icon: Group },
];

export function Header({ isLoggedIn }: HeaderProps) {
  const pathname = usePathname();

  const isPublicPage = [
    "/",
    "/login",
    "/register",
    "/forgot-password",
  ].includes(pathname);


  const router = useRouter();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [loading, setLoading] = useState(false);


useEffect(() => {
  const savedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)" ).matches;

  const shouldUseDark =
    savedTheme === "dark" ||
    (savedTheme === null && prefersDark);

  document.documentElement.classList.toggle("dark", shouldUseDark);
  setIsDarkMode(shouldUseDark);
}, []);

function toggleTheme() {
  const nextDarkMode = !isDarkMode;

  document.documentElement.classList.toggle("dark", nextDarkMode);
  localStorage.setItem("theme", nextDarkMode ? "dark" : "light");
  setIsDarkMode(nextDarkMode);
}


  async function handleLogout() {
  try {
    setLoading(true);
    const response = await logout();

    if(!response.success){
      return;
    }

    setLoading(false);

    router.replace("/");
    router.refresh();

  } catch (error) {
    console.error("Logout failed:", error);
  } finally{
    setLoading(false);
  }
}

  return (
    <header
      style={{
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
      }}
      className="sticky top-0 z-50"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link
          href={isPublicPage ? "/" : "/overview"}
          className="flex items-center gap-2 font-semibold text-[var(--text-primary)]"
        >
          <Activity size={20} className="text-[var(--accent)]" />
          <span className="text-sm">SystemHealth</span>
        </Link>

        {isPublicPage ? (
          <nav className="flex items-center gap-4">
            <Link
              href="/#features"
              className="hidden text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline"
            >
              Features
            </Link>

            <Link
              href="/#how-it-works"
              className="hidden text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline"
            >
              How it works
            </Link>

            {!isLoggedIn && (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                >
                  Login
                </Link>

                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                >
                  Get started
                  <ArrowRight size={15} />
                </Link>
              </>
            )}

            {isLoggedIn && (
              <Link
                href="/overview"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
              >
                Dashboard
                <ArrowRight size={15} />
              </Link>
            )}
          </nav>
        ) : (
          <nav className="flex items-center justify-between w-full pl-8">
            {/* Main Nav Links pushed to the left */}
            <div className="flex items-center gap-1">
              {dashboardLinks.map(({ href, label, icon: Icon }) => {
                const active =
                  pathname === href ||
                  (href === "/servers" && pathname.startsWith("/servers"));

                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--accent-subtle)] text-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon size={14} />
                    {label}
                  </Link>
                );
              })}
            </div>

            {/* Notification and User Profile  */}
            <div className="flex items-center gap-2">
              <Link
              href="/alerts"
              aria-label="View notifications"
              className="relative cursor-pointer flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
              >
                <Bell size={17} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" />
              </Link>

              {/* ===================== User icon ======================================= */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  aria-label="Open account menu"
                  aria-expanded={accountMenuOpen}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-2)]"
                >
                  <User size={17} />
                </button>

                {accountMenuOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close account menu"
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setAccountMenuOpen(false)}
                    />

                    <div className="absolute right-0 top-12 z-50 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl">
                      <div className="border-b border-[var(--border)] px-3 py-2">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          Account
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Manage your preferences
                        </p>
                      </div>

                      <Link
                        href="/settings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-2)]"
                      >
                        <User size={16} />
                        Profile & settings
                      </Link>

                      <Link
                       href="/settings/notifications"
                       onClick={() => setAccountMenuOpen(false)}
                       className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-2)]"
                      >
                        <Bell size={16}/>
                        Notification preferences
                      </Link>

                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-2)]"
                      >
                        <span className="flex items-center gap-3">
                          {isDarkMode ? <Moon size={16} /> : <Sun size={16} />}
                          Appearance
                        </span>

                        <span className="text-xs text-[var(--text-secondary)]">
                          {isDarkMode ? "Dark" : "Light"}
                        </span>
                      </button>

                      <div className="my-1 border-t border-[var(--border)]" />

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-500 hover:bg-red-500/10"
                      >
                        <LogOut size={16} />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>

            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
