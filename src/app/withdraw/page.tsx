"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  increment,
  serverTimestamp,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import {
  Wallet,
  TrendingUp,
  ArrowDownToLine,
  DollarSign,
  CheckCircle2,
  Clock,
  XCircle,
  BarChart3,
  History,
  Coins,
  ArrowUpRight,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

const POINTS_PER_DOLLAR = 10; // 10 points = $1

interface Report {
  id: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: any;
  reward_given: boolean;
  municipality: string;
}

interface Withdrawal {
  id: string;
  amount: number;
  points_deducted: number;
  upi_id: string;
  status: "pending" | "completed" | "rejected";
  created_at: any;
}

const CustomTooltipStyle = {
  backgroundColor: "#111827",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "16px",
  padding: "12px 16px",
  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.4)",
};

export default function WithdrawPage() {
  const { user, userData, loading: authLoading } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [upiId, setUpiId] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/login");
        return;
      }
      if (userData?.role === "admin") {
        router.push("/admin");
        return;
      }
    }
    if (!user) return;

    // Listen to reports
    const reportsQuery = query(
      collection(db, "reports"),
      where("user_id", "==", user.uid)
    );
    const unsubReports = onSnapshot(reportsQuery, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Report));
      setReports(data);
    });

    // Listen to withdrawals
    const withdrawalsQuery = query(
      collection(db, "withdrawals"),
      where("user_id", "==", user.uid)
    );
    const unsubWithdrawals = onSnapshot(withdrawalsQuery, (snap) => {
      const data = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Withdrawal))
        .sort((a, b) => {
          const timeA = a.created_at?.toMillis?.() || 0;
          const timeB = b.created_at?.toMillis?.() || 0;
          return timeB - timeA;
        });
      setWithdrawals(data);
      setLoading(false);
    }, (err) => {
      console.error("Withdrawals listener error:", err);
      setLoading(false); // Don't freeze on permission errors
    });

    return () => {
      unsubReports();
      unsubWithdrawals();
    };
  }, [user, userData, authLoading, router]);

  const analytics = useMemo(() => {
    const totalPoints = userData?.reward_points || 0;
    const walletBalance = totalPoints / POINTS_PER_DOLLAR;
    const totalEarned =
      reports.filter((r) => r.status === "approved").length *
      (1 / 1); // $1 per approved report
    const totalWithdrawn = withdrawals
      .filter((w) => w.status !== "rejected")
      .reduce((sum, w) => sum + w.amount, 0);
    const pendingWithdrawals = withdrawals.filter(
      (w) => w.status === "pending"
    ).length;
    const completedWithdrawals = withdrawals.filter(
      (w) => w.status === "completed"
    ).length;

    // Monthly earnings data
    const monthlyMap: Record<string, { month: string; earned: number; withdrawn: number }> = {};
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // Initialize last 6 months
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
      monthlyMap[key] = { month: months[d.getMonth()], earned: 0, withdrawn: 0 };
    }

    reports.forEach((r) => {
      if (r.status === "approved" && r.submitted_at?.toDate) {
        const date = r.submitted_at.toDate();
        const key = `${months[date.getMonth()]} ${date.getFullYear()}`;
        if (monthlyMap[key]) {
          monthlyMap[key].earned += 1; // $1 per report
        }
      }
    });

    withdrawals.forEach((w) => {
      if (w.status !== "rejected" && w.created_at?.toDate) {
        const date = w.created_at.toDate();
        const key = `${months[date.getMonth()]} ${date.getFullYear()}`;
        if (monthlyMap[key]) {
          monthlyMap[key].withdrawn += w.amount;
        }
      }
    });

    const earningsTimeline = Object.values(monthlyMap);

    // Weekly micro-breakdown for bar chart
    const weeklyEarnings: { day: string; amount: number }[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      const count = reports.filter((r) => {
        if (r.status !== "approved" || !r.submitted_at?.toDate) return false;
        const t = r.submitted_at.toDate();
        return t >= dayStart && t < dayEnd;
      }).length;
      weeklyEarnings.push({ day: dayNames[d.getDay()], amount: count });
    }

    return {
      walletBalance,
      totalEarned,
      totalWithdrawn,
      pendingWithdrawals,
      completedWithdrawals,
      earningsTimeline,
      weeklyEarnings,
    };
  }, [reports, withdrawals, userData]);

  const handleWithdraw = async () => {
    setError("");
    const amount = parseFloat(withdrawAmount);

    if (!upiId.trim()) {
      setError("Please enter your UPI ID");
      return;
    }
    if (!upiId.includes("@")) {
      setError("Please enter a valid UPI ID (e.g., name@upi)");
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    if (amount > analytics.walletBalance) {
      setError("Insufficient balance");
      return;
    }
    if (amount < 1) {
      setError("Minimum withdrawal is $1.00");
      return;
    }

    setSubmitting(true);
    try {
      const pointsToDeduct = Math.round(amount * POINTS_PER_DOLLAR);

      // Create withdrawal record
      await addDoc(collection(db, "withdrawals"), {
        user_id: user!.uid,
        user_name: userData?.name || "Anonymous",
        user_email: userData?.email || "",
        amount: amount,
        points_deducted: pointsToDeduct,
        upi_id: upiId.trim(),
        status: "completed",
        created_at: serverTimestamp(),
      });

      // Deduct points from user
      const userRef = doc(db, "users", user!.uid);
      await updateDoc(userRef, {
        reward_points: increment(-pointsToDeduct),
      });

      setSuccess(true);
      setUpiId("");
      setWithdrawAmount("");
      setTimeout(() => {
        setSuccess(false);
        setShowWithdrawModal(false);
      }, 2500);
    } catch (err) {
      console.error("Withdrawal failed:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-28 pb-12 px-4 relative overflow-hidden bg-civic-bg">
      <div className="mesh-bg" />

      <div className="relative max-w-6xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full bg-primary-500/10 text-primary-500 border border-primary-500/20">
                Wallet
              </span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold mb-4 tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent italic">
              Earnings & Withdraw
            </h1>
            <p className="text-gray-400 text-lg font-medium">
              Track your earnings and withdraw funds directly to your UPI.
            </p>
          </div>
          <button
            onClick={() => setShowWithdrawModal(true)}
            disabled={analytics.walletBalance < 1}
            className="btn-primary group h-14 px-8 flex items-center gap-3 self-start md:self-auto text-base"
          >
            <ArrowDownToLine className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
            <span>Withdraw Funds</span>
          </button>
        </div>

        {/* Wallet Balance Hero */}
        <div className="glass-card p-8 md:p-10 mb-8 relative overflow-hidden bg-gradient-to-br from-primary-500/5 to-accent-500/5 border-primary-500/10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-widest">
                  Available Balance
                </p>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl md:text-6xl font-extrabold bg-gradient-to-br from-white via-white to-gray-400 bg-clip-text text-transparent font-civic-display">
                  ${analytics.walletBalance.toFixed(2)}
                </span>
                <span className="text-sm text-gray-500 font-bold">USD</span>
              </div>
              <p className="text-gray-500 text-sm mt-3 font-medium">
                <Coins className="w-3.5 h-3.5 inline mr-1 text-primary-400" />
                $1.00 per approved report
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
              <div className="px-6 py-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10">
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Total Earned</p>
                <p className="text-2xl font-extrabold text-white">${analytics.totalEarned.toFixed(2)}</p>
              </div>
              <div className="px-6 py-4 rounded-2xl bg-amber-500/5 border border-amber-500/10">
                <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Withdrawn</p>
                <p className="text-2xl font-extrabold text-white">${analytics.totalWithdrawn.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Approved Reports", value: reports.filter(r => r.status === "approved").length, icon: CheckCircle2, color: "emerald" },
            { label: "Pending Reports", value: reports.filter(r => r.status === "pending").length, icon: Clock, color: "amber" },
            { label: "Pending Payouts", value: analytics.pendingWithdrawals, icon: ArrowDownToLine, color: "accent" },
            { label: "Completed Payouts", value: analytics.completedWithdrawals, icon: CheckCircle2, color: "primary" },
          ].map((stat, i) => (
            <div key={i} className="glass-card p-5 bg-white/[0.02]">
              <div className="flex items-center gap-2 mb-3">
                <div className={`p-1.5 rounded-lg ${stat.color === "emerald" ? "bg-emerald-500/10 border border-emerald-500/20" : stat.color === "amber" ? "bg-amber-500/10 border border-amber-500/20" : stat.color === "accent" ? "bg-accent-500/10 border border-accent-500/20" : "bg-primary-500/10 border border-primary-500/20"}`}>
                  <stat.icon className={`w-3.5 h-3.5 ${stat.color === "emerald" ? "text-emerald-400" : stat.color === "amber" ? "text-amber-400" : stat.color === "accent" ? "text-accent-400" : "text-primary-400"}`} />
                </div>
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{stat.label}</p>
              </div>
              <p className="text-2xl font-bold bg-gradient-to-br from-white to-gray-400 bg-clip-text text-transparent">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Charts Section */}
        <div className="grid lg:grid-cols-5 gap-6 mb-8">
          {/* Earnings Timeline - Large Chart */}
          <div className="lg:col-span-3 glass-card p-8 bg-white/[0.01]">
            <div className="flex items-center gap-3 mb-8">
              <TrendingUp className="w-5 h-5 text-primary-400" />
              <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Earnings Overview</h3>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.earningsTimeline}>
                  <defs>
                    <linearGradient id="colorEarned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorWithdrawn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#6b7280", fontSize: 11 }} dy={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#6b7280", fontSize: 11 }} dx={-10} tickFormatter={(v) => `$${v}`} />
                  <Tooltip contentStyle={CustomTooltipStyle} formatter={(value: any) => [`$${Number(value).toFixed(2)}`, undefined]} />
                  <Area type="monotone" dataKey="earned" name="Earned" stroke="#22c55e" fillOpacity={1} fill="url(#colorEarned)" strokeWidth={3} />
                  <Area type="monotone" dataKey="withdrawn" name="Withdrawn" stroke="#f59e0b" fillOpacity={1} fill="url(#colorWithdrawn)" strokeWidth={2} strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-1 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-bold text-gray-500 uppercase">Earned</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-1 rounded-full bg-amber-500" />
                <span className="text-[10px] font-bold text-gray-500 uppercase">Withdrawn</span>
              </div>
            </div>
          </div>

          {/* Weekly Activity - Small Chart */}
          <div className="lg:col-span-2 glass-card p-8 bg-white/[0.01]">
            <div className="flex items-center gap-3 mb-8">
              <BarChart3 className="w-5 h-5 text-accent-400" />
              <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">This Week</h3>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weeklyEarnings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#6b7280", fontSize: 11 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#6b7280", fontSize: 11 }} dx={-10} tickFormatter={(v) => `$${v}`} />
                  <Tooltip contentStyle={CustomTooltipStyle} formatter={(value: any) => [`$${value}`, "Earned"]} />
                  <Bar dataKey="amount" fill="#22c55e" radius={[8, 8, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Withdrawals */}
        <div className="glass-card p-8 bg-white/[0.01]">
          <div className="flex items-center gap-3 mb-8">
            <History className="w-5 h-5 text-gray-400" />
            <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Withdrawal History</h3>
          </div>

          {withdrawals.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-5">
                <ArrowDownToLine className="w-8 h-8 text-gray-600" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-white">No Withdrawals Yet</h3>
              <p className="text-gray-500 text-sm font-medium max-w-sm mx-auto">
                Once you have sufficient balance, you can withdraw funds to your UPI account.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {withdrawals.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      w.status === "completed" ? "bg-emerald-500/10 border border-emerald-500/20" :
                      w.status === "rejected" ? "bg-red-500/10 border border-red-500/20" :
                      "bg-amber-500/10 border border-amber-500/20"
                    }`}>
                      {w.status === "completed" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : w.status === "rejected" ? (
                        <XCircle className="w-5 h-5 text-red-400" />
                      ) : (
                        <Clock className="w-5 h-5 text-amber-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        ${w.amount.toFixed(2)}
                        <span className="text-gray-500 font-medium ml-2 text-xs">via UPI</span>
                      </p>
                      <p className="text-xs text-gray-500 font-mono mt-0.5">{w.upi_id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
                      w.status === "completed" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                      w.status === "rejected" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                      "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    }`}>
                      {w.status}
                    </span>
                    <span className="text-xs text-gray-600 font-medium">
                      {w.created_at?.toDate?.()?.toLocaleDateString() || "—"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in">
          <div
            className="w-full max-w-md animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glass-card p-8 border-primary-500/10 bg-civic-card">
              {success ? (
                <div className="text-center py-8 animate-fade-in">
                  <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Withdrawal Submitted!</h3>
                  <p className="text-gray-400 text-sm font-medium">
                    Your request is being processed. Funds will be transferred shortly.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                      <ArrowDownToLine className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">Withdraw Funds</h3>
                      <p className="text-xs text-gray-500 font-medium">
                        Available: ${analytics.walletBalance.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5 mt-8">
                    {/* Amount Input */}
                    <div>
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">
                        Amount (USD)
                      </label>
                      <div className="relative">
                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                        <input
                          type="number"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          placeholder="0.00"
                          min="1"
                          max={analytics.walletBalance}
                          step="0.01"
                          className="input-field !pl-12 text-xl font-bold"
                        />
                      </div>
                      <button
                        onClick={() => setWithdrawAmount(analytics.walletBalance.toFixed(2))}
                        className="text-[10px] font-bold text-primary-400 uppercase tracking-widest mt-2 hover:text-primary-300 transition-colors"
                      >
                        Withdraw Max
                      </button>
                    </div>

                    {/* UPI Input */}
                    <div>
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">
                        UPI ID
                      </label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@upi"
                        className="input-field"
                      />
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium animate-fade-in">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        {error}
                      </div>
                    )}

                    {/* Summary */}
                    {withdrawAmount && parseFloat(withdrawAmount) > 0 && (
                      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2 animate-fade-in">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500 font-medium">Amount</span>
                          <span className="text-white font-bold">${parseFloat(withdrawAmount).toFixed(2)}</span>
                        </div>
                        <div className="border-t border-white/5 pt-2 mt-2 flex justify-between text-sm">
                          <span className="text-gray-500 font-medium">Remaining Balance</span>
                          <span className="text-primary-400 font-bold">
                            ${(analytics.walletBalance - parseFloat(withdrawAmount)).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={() => {
                          setShowWithdrawModal(false);
                          setError("");
                          setUpiId("");
                          setWithdrawAmount("");
                        }}
                        className="btn-secondary flex-1"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleWithdraw}
                        disabled={submitting}
                        className="btn-primary flex-1 flex items-center justify-center gap-2"
                      >
                        {submitting ? (
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            Confirm Withdrawal
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
