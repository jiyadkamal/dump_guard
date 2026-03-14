"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  collection,
  query,
  onSnapshot,
  doc,
  updateDoc,
  increment,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend,
} from "recharts";

interface Report {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  image_base64: string;
  latitude: number;
  longitude: number;
  description: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: any;
  verified_at: any;
  municipality: string;
  reward_given: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  approved: "#10b981",
  rejected: "#ef4444",
};

const PIE_COLORS = ["#f59e0b", "#10b981", "#ef4444"];

const CustomTooltipStyle = {
  backgroundColor: "#1e293b",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "12px",
  padding: "10px 14px",
  color: "#e2e8f0",
  fontSize: "13px",
};

export default function AdminDashboard() {
  const { user, userData, loading: authLoading } = useAuth();
  const router = useRouter();
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"analytics" | "moderation">("analytics");

  useEffect(() => {
    if (!authLoading && (!user || userData?.role !== "admin")) {
      router.push("/");
      return;
    }
  }, [user, userData, authLoading, router]);

  useEffect(() => {
    if (!user || userData?.role !== "admin") return;

    const q = query(collection(db, "reports"));
    const unsubscribe = onSnapshot(q, (snap) => {
      const data = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Report))
        .sort((a, b) => {
          const timeA = a.submitted_at?.toMillis?.() || 0;
          const timeB = b.submitted_at?.toMillis?.() || 0;
          return timeB - timeA;
        });
      setAllReports(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, userData]);

  // Analytics Data
  const analytics = useMemo(() => {
    const pending = allReports.filter((r) => r.status === "pending").length;
    const approved = allReports.filter((r) => r.status === "approved").length;
    const rejected = allReports.filter((r) => r.status === "rejected").length;
    const totalRewards = approved * 10;

    // Status distribution for pie chart
    const statusData = [
      { name: "Pending", value: pending, color: "#f59e0b" },
      { name: "Approved", value: approved, color: "#10b981" },
      { name: "Rejected", value: rejected, color: "#ef4444" },
    ].filter((d) => d.value > 0);

    // Reports by municipality (bar chart)
    const municipalityMap: Record<string, { total: number; approved: number; rejected: number; pending: number }> = {};
    allReports.forEach((r) => {
      const key = r.municipality || "Unknown";
      if (!municipalityMap[key]) municipalityMap[key] = { total: 0, approved: 0, rejected: 0, pending: 0 };
      municipalityMap[key].total++;
      municipalityMap[key][r.status]++;
    });
    const municipalityData = Object.entries(municipalityMap)
      .map(([name, data]) => ({ name: name.length > 12 ? name.slice(0, 12) + "…" : name, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    // Reports over time (area chart) - group by day
    const timeMap: Record<string, { date: string; reports: number; approved: number }> = {};
    allReports.forEach((r) => {
      const date = r.submitted_at?.toDate?.();
      if (date) {
        const key = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        if (!timeMap[key]) timeMap[key] = { date: key, reports: 0, approved: 0 };
        timeMap[key].reports++;
        if (r.status === "approved") timeMap[key].approved++;
      }
    });
    const timelineData = Object.values(timeMap).reverse().slice(-14);

    // Top reporters
    const reporterMap: Record<string, { name: string; email: string; count: number; approved: number }> = {};
    allReports.forEach((r) => {
      if (!reporterMap[r.user_id]) reporterMap[r.user_id] = { name: r.user_name, email: r.user_email, count: 0, approved: 0 };
      reporterMap[r.user_id].count++;
      if (r.status === "approved") reporterMap[r.user_id].approved++;
    });
    const topReporters = Object.values(reporterMap).sort((a, b) => b.count - a.count).slice(0, 5);

    return { pending, approved, rejected, totalRewards, statusData, municipalityData, timelineData, topReporters };
  }, [allReports]);

  const pendingReports = useMemo(() => allReports.filter((r) => r.status === "pending"), [allReports]);

  const handleApprove = async (report: Report) => {
    setActionLoading(report.id);
    try {
      const reportRef = doc(db, "reports", report.id);
      await updateDoc(reportRef, { status: "approved", verified_at: Timestamp.now(), reward_given: true });
      const userRef = doc(db, "users", report.user_id);
      await updateDoc(userRef, { reward_points: increment(10), reports_approved: increment(1) });
    } catch (err) {
      console.error("Failed to approve:", err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (report: Report) => {
    setActionLoading(report.id);
    try {
      const reportRef = doc(db, "reports", report.id);
      await updateDoc(reportRef, { status: "rejected", verified_at: Timestamp.now() });
    } catch (err) {
      console.error("Failed to reject:", err);
    } finally {
      setActionLoading(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (userData?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card p-10 text-center">
          <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
          <p className="text-gray-400">You do not have admin permissions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4 relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-[400px] h-[400px] bg-amber-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-40 left-20 w-[300px] h-[300px] bg-primary-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">Admin</span>
            </div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-400 text-sm">Overview and report moderation</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-8">
          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "analytics"
                ? "bg-gradient-to-r from-primary-500/20 to-accent-500/20 text-white border border-primary-500/30 shadow-lg shadow-primary-500/10"
                : "bg-white/5 text-gray-400 hover:bg-white/10 border border-transparent"
            }`}
          >
            📊 Analytics
          </button>
          <button
            onClick={() => setActiveTab("moderation")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === "moderation"
                ? "bg-gradient-to-r from-primary-500/20 to-accent-500/20 text-white border border-primary-500/30 shadow-lg shadow-primary-500/10"
                : "bg-white/5 text-gray-400 hover:bg-white/10 border border-transparent"
            }`}
          >
            ✅ Moderation
            {analytics.pending > 0 && (
              <span className="w-5 h-5 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {analytics.pending}
              </span>
            )}
          </button>
        </div>

        {/* ==================== ANALYTICS TAB ==================== */}
        {activeTab === "analytics" && (
          <div className="animate-fade-in space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Reports", value: allReports.length, icon: "📋", gradient: "from-blue-500/20 to-blue-600/20", border: "border-blue-500/20", text: "text-blue-400" },
                { label: "Pending", value: analytics.pending, icon: "⏳", gradient: "from-amber-500/20 to-amber-600/20", border: "border-amber-500/20", text: "text-amber-400" },
                { label: "Approved", value: analytics.approved, icon: "✅", gradient: "from-emerald-500/20 to-emerald-600/20", border: "border-emerald-500/20", text: "text-emerald-400" },
                { label: "Rewards Given", value: `${analytics.totalRewards} pts`, icon: "🏆", gradient: "from-purple-500/20 to-purple-600/20", border: "border-purple-500/20", text: "text-purple-400" },
              ].map((stat, i) => (
                <div key={i} className={`glass-card p-5 bg-gradient-to-br ${stat.gradient} border ${stat.border} hover:scale-[1.02] transition-transform`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-2xl">{stat.icon}</span>
                  </div>
                  <p className={`text-3xl font-bold ${stat.text}`}>{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-1 font-medium">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Charts Row 1 */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Reports Timeline */}
              <div className="lg:col-span-2 glass-card p-6">
                <h3 className="text-lg font-semibold mb-1">Reports Over Time</h3>
                <p className="text-xs text-gray-500 mb-4">Daily report submissions (last 14 days)</p>
                {analytics.timelineData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={analytics.timelineData}>
                      <defs>
                        <linearGradient id="gradientReports" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4db867" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#4db867" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradientApproved" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#36a8f8" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#36a8f8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={CustomTooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }} />
                      <Area type="monotone" dataKey="reports" name="Submitted" stroke="#4db867" fill="url(#gradientReports)" strokeWidth={2} />
                      <Area type="monotone" dataKey="approved" name="Approved" stroke="#36a8f8" fill="url(#gradientApproved)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[260px] flex items-center justify-center text-gray-500 text-sm">No data yet</div>
                )}
              </div>

              {/* Status Pie */}
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold mb-1">Status Distribution</h3>
                <p className="text-xs text-gray-500 mb-4">Breakdown by report status</p>
                {analytics.statusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie
                        data={analytics.statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                      >
                        {analytics.statusData.map((entry, index) => (
                          <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={CustomTooltipStyle} />
                      <Legend
                        wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }}
                        formatter={(value: string) => <span style={{ color: "#94a3b8" }}>{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[260px] flex items-center justify-center text-gray-500 text-sm">No data yet</div>
                )}
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Municipality Bar Chart */}
              <div className="lg:col-span-2 glass-card p-6">
                <h3 className="text-lg font-semibold mb-1">Reports by Municipality</h3>
                <p className="text-xs text-gray-500 mb-4">Top reporting areas</p>
                {analytics.municipalityData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={analytics.municipalityData} barGap={2}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={50} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={CustomTooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }} />
                      <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[280px] flex items-center justify-center text-gray-500 text-sm">No data yet</div>
                )}
              </div>

              {/* Top Reporters */}
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold mb-1">Top Reporters</h3>
                <p className="text-xs text-gray-500 mb-4">Most active citizens</p>
                {analytics.topReporters.length > 0 ? (
                  <div className="space-y-3">
                    {analytics.topReporters.map((reporter, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/[0.08] transition-colors">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          i === 0 ? "bg-amber-500/20 text-amber-400" :
                          i === 1 ? "bg-gray-400/20 text-gray-300" :
                          i === 2 ? "bg-orange-500/20 text-orange-400" :
                          "bg-white/10 text-gray-400"
                        }`}>
                          {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{reporter.name}</p>
                          <p className="text-xs text-gray-500 truncate">{reporter.email}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-primary-400">{reporter.count}</p>
                          <p className="text-[10px] text-gray-500">{reporter.approved} approved</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-gray-500 text-sm">No reporters yet</div>
                )}
              </div>
            </div>

            {/* Quick Stats Footer */}
            <div className="glass-card p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Approval Rate</p>
                  <p className="text-2xl font-bold text-emerald-400">
                    {allReports.length > 0 ? Math.round((analytics.approved / allReports.length) * 100) : 0}%
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Rejection Rate</p>
                  <p className="text-2xl font-bold text-red-400">
                    {allReports.length > 0 ? Math.round((analytics.rejected / allReports.length) * 100) : 0}%
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Unique Reporters</p>
                  <p className="text-2xl font-bold text-accent-400">{analytics.topReporters.length}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Municipalities</p>
                  <p className="text-2xl font-bold text-purple-400">{analytics.municipalityData.length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODERATION TAB ==================== */}
        {activeTab === "moderation" && (
          <div className="animate-fade-in">
            {pendingReports.length === 0 ? (
              <div className="glass-card p-12 text-center">
                <div className="text-5xl mb-4">🎉</div>
                <h3 className="text-xl font-semibold mb-2">All Clear!</h3>
                <p className="text-gray-400">No pending reports to review. Check back later.</p>
              </div>
            ) : (
              <div className="grid gap-5">
                <p className="text-sm text-gray-400">{pendingReports.length} report{pendingReports.length > 1 ? "s" : ""} awaiting review</p>
                {pendingReports.map((report) => (
                  <div key={report.id} className="glass-card overflow-hidden hover:bg-white/[0.07] transition-all duration-300">
                    <div className="flex flex-col lg:flex-row">
                      {/* Image */}
                      <div
                        className="w-full lg:w-72 h-56 lg:h-auto flex-shrink-0 cursor-pointer overflow-hidden"
                        onClick={() => setPreviewImage(report.image_base64)}
                      >
                        <img src={report.image_base64} alt="Report evidence" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 p-6">
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <span className="status-pending">Pending Review</span>
                          <span className="text-xs text-gray-500">
                            {report.submitted_at?.toDate?.()?.toLocaleString() || "—"}
                          </span>
                        </div>

                        {report.description && (
                          <p className="text-gray-300 text-sm mb-4">{report.description}</p>
                        )}

                        <div className="grid grid-cols-2 gap-3 mb-5">
                          <div className="p-3 rounded-lg bg-white/5">
                            <p className="text-xs text-gray-500 mb-1">Reporter</p>
                            <p className="text-sm font-medium truncate">{report.user_name}</p>
                            <p className="text-xs text-gray-500 truncate">{report.user_email}</p>
                          </div>
                          <div className="p-3 rounded-lg bg-white/5">
                            <p className="text-xs text-gray-500 mb-1">Location</p>
                            <p className="text-sm font-medium">{report.municipality || "Unknown"}</p>
                            <p className="text-xs text-gray-500">{report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}</p>
                          </div>
                        </div>

                        <a
                          href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=17/${report.latitude}/${report.longitude}`}
                          target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-accent-400 hover:text-accent-300 transition-colors mb-5"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          View on Map
                        </a>

                        <div className="flex gap-3">
                          <button
                            onClick={() => handleApprove(report)}
                            disabled={actionLoading === report.id}
                            className="btn-primary !py-2.5 !px-5 text-sm"
                          >
                            {actionLoading === report.id ? "Processing..." : "✅ Approve (+10 pts)"}
                          </button>
                          <button
                            onClick={() => handleReject(report)}
                            disabled={actionLoading === report.id}
                            className="btn-danger !py-2.5 !px-5 text-sm"
                          >
                            ❌ Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl max-h-[85vh]">
            <img src={previewImage} alt="Full preview" className="max-w-full max-h-[85vh] rounded-2xl object-contain" />
            <button onClick={() => setPreviewImage(null)} className="absolute -top-3 -right-3 w-10 h-10 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center hover:bg-white/20 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
