"use client";

import Link from "next/link";
import { useAuth } from "@/lib/hooks/useAuth";
import { useState } from "react";
import { 
  LogOut, 
  LayoutDashboard, 
  PlusCircle, 
  ClipboardList, 
  Home, 
  Menu, 
  X, 
  Coins,
  ShieldCheck,
  Wallet
} from "lucide-react";

export default function Navbar() {
  const { user, userData, logout, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdmin = userData?.role === "admin";

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-civic-darker/60 backdrop-blur-2xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href={isAdmin ? "/admin" : "/"} className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/20 group-hover:shadow-primary-500/40 transition-all group-hover:scale-105">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-white to-gray-400 bg-clip-text text-transparent">
              DumpGuard
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-2">
            {!isAdmin ? (
              <>
                <Link 
                  href="/" 
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                >
                  <Home className="w-4 h-4" />
                  Home
                </Link>
                {user && (
                  <>
                    <Link 
                      href="/reports/submit" 
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                    >
                      <PlusCircle className="w-4 h-4" />
                      New Report
                    </Link>
                    <Link 
                      href="/reports" 
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                    >
                      <ClipboardList className="w-4 h-4" />
                      My Reports
                    </Link>
                    <Link 
                      href="/withdraw" 
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                    >
                      <Wallet className="w-4 h-4" />
                      Withdraw
                    </Link>
                  </>
                )}
              </>
            ) : (
              <Link 
                href="/admin" 
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 transition-all text-sm font-bold"
              >
                <LayoutDashboard className="w-4 h-4" />
                Admin Panel
              </Link>
            )}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-4">
            {loading ? (
              <div className="w-10 h-10 rounded-full bg-white/5 animate-pulse" />
            ) : user ? (
              <div className="flex items-center gap-4">
                {userData?.role !== "admin" && (
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20">
                    <Coins className="w-4 h-4 text-primary-400" />
                    <span className="text-sm font-bold text-primary-400">${((userData?.reward_points || 0) / 10).toFixed(2)}</span>
                  </div>
                )}
                <button 
                  onClick={logout} 
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link href="/login" className="btn-primary !px-6 !py-2.5 text-sm">
                Login
              </Link>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden py-6 border-t border-white/5 animate-fade-in">
            <div className="flex flex-col gap-2">
              {!isAdmin ? (
                <>
                  <Link href="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-all font-medium">
                    <Home className="w-5 h-5" />
                    Home
                  </Link>
                  {user && (
                    <>
                      <Link href="/reports/submit" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-all font-medium">
                        <PlusCircle className="w-5 h-5" />
                        New Report
                      </Link>
                      <Link href="/reports" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-all font-medium">
                        <ClipboardList className="w-5 h-5" />
                        My Reports
                      </Link>
                      <Link href="/withdraw" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-all font-medium">
                        <Wallet className="w-5 h-5" />
                        Withdraw
                      </Link>
                      <div className="mx-4 my-4 p-4 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Coins className="w-5 h-5 text-primary-400" />
                          <span className="text-primary-400 font-bold">${((userData?.reward_points || 0) / 10).toFixed(2)}</span>
                        </div>
                      </div>
                    </>
                  )}
                  {!user && !loading && (
                    <Link href="/login" onClick={() => setMenuOpen(false)} className="mx-4 mt-4 btn-primary text-center">
                      Login
                    </Link>
                  )}
                </>
              ) : (
                <Link href="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 transition-all font-bold">
                  <LayoutDashboard className="w-5 h-5" />
                  Admin Panel
                </Link>
              )}

              {user && (
                <button 
                  onClick={() => { logout(); setMenuOpen(false); }} 
                  className="flex items-center gap-3 px-4 py-3.5 mx-4 mt-2 rounded-2xl text-red-400 bg-red-400/5 hover:bg-red-400/10 transition-all font-medium"
                >
                  <LogOut className="w-5 h-5" />
                  Logout
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
