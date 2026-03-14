"use client";

import Link from "next/link";
import { useAuth } from "@/lib/hooks/useAuth";
import { useState } from "react";

export default function Navbar() {
  const { user, userData, logout, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-civic-darker/80 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-shadow">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
              CleanWatch
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {userData?.role === "admin" ? (
              <Link href="/admin" className="px-4 py-2 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-amber-400/10 transition-all text-sm font-medium">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/" className="px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium">
                  Home
                </Link>
                {user && (
                  <>
                    <Link href="/reports/submit" className="px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium">
                      Submit Report
                    </Link>
                    <Link href="/reports" className="px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium">
                      My Reports
                    </Link>
                  </>
                )}
              </>
            )}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {loading ? (
              <div className="w-8 h-8 rounded-full bg-white/10 animate-pulse" />
            ) : user ? (
              <div className="flex items-center gap-3">
                {userData?.role !== "admin" && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-semibold text-primary-400">{userData?.reward_points || 0} pts</span>
                  </div>
                )}
                <button onClick={logout} className="text-gray-400 hover:text-white text-sm font-medium transition-colors">
                  Logout
                </button>
              </div>
            ) : (
              <Link href="/login" className="btn-primary !px-5 !py-2 text-sm">
                Login
              </Link>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden py-4 border-t border-white/10 animate-fade-in">
            <div className="flex flex-col gap-1">
              <Link href="/" onClick={() => setMenuOpen(false)} className="px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium">
                Home
              </Link>
              {user && userData?.role === "admin" ? (
                <>
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className="px-4 py-3 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-amber-400/10 transition-all text-sm font-medium">
                    Dashboard
                  </Link>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-sm text-amber-400 font-semibold">Admin</span>
                    <button onClick={() => { logout(); setMenuOpen(false); }} className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors">
                      Logout
                    </button>
                  </div>
                </>
              ) : user ? (
                <>
                  <Link href="/reports/submit" onClick={() => setMenuOpen(false)} className="px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium">
                    Submit Report
                  </Link>
                  <Link href="/reports" onClick={() => setMenuOpen(false)} className="px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all text-sm font-medium">
                    My Reports
                  </Link>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-sm text-primary-400 font-semibold">{userData?.reward_points || 0} reward points</span>
                    <button onClick={() => { logout(); setMenuOpen(false); }} className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors">
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                <Link href="/login" onClick={() => setMenuOpen(false)} className="mx-4 btn-primary text-center text-sm">
                  Login
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
