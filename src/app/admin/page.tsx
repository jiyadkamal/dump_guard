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
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend,
} from "recharts";
import { 
  ShieldCheck, 
  BarChart3, 
  CheckCircle2, 
  Clock, 
  XSquare, 
  Gift, 
  Map as MapIcon, 
  TrendingUp, 
  PieChart as PieChartIcon, 
  Users,
  ExternalLink,
  Check,
  X,
  Maximize2,
  History as HistoryIcon
} from "lucide-react";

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
  full_address: string;
  reward_given: boolean;
}

const PIE_COLORS = ["#f59e0b", "#10b981", "#ef4444"];

const CustomTooltipStyle = {
  backgroundColor: "#111827",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "16px",
  padding: "12px 16px",
  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.4)",
};

export default function AdminDashboard() {
  const { user, userData, loading: authLoading } = useAuth();
  const router = useRouter();
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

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

  // Analytics Logic
  const analytics = useMemo(() => {
    const pending = allReports.filter((r) => r.status === "pending").length;
    const approved = allReports.filter((r) => r.status === "approved").length;
    const rejected = allReports.filter((r) => r.status === "rejected").length;
    const totalRewards = approved * 10;

    const statusData = [
      { name: "Pending", value: pending },
      { name: "Approved", value: approved },
      { name: "Rejected", value: rejected },
    ].filter((d) => d.value > 0);

    const municipalityMap: Record<string, { total: number; approved: number; rejected: number; pending: number }> = {};
    allReports.forEach((r) => {
      const key = r.municipality || "Unknown";
      if (!municipalityMap[key]) municipalityMap[key] = { total: 0, approved: 0, rejected: 0, pending: 0 };
      municipalityMap[key].total++;
      municipalityMap[key][r.status]++;
    });
    const municipalityData = Object.entries(municipalityMap)
      .map(([name, data]) => ({ name: name.length > 15 ? name.slice(0, 15) + "…" : name, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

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
    const timelineData = Object.values(timeMap).reverse().slice(-10);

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

      // Trigger Email Notification
      console.log(`[Admin] Triggering email for ${report.id}. Image present: ${!!report.image_base64}`);
      try {
        await fetch("/api/email/approve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reportId: report.id,
            reporterName: report.user_name,
            reporterEmail: report.user_email,
            description: report.description,
            latitude: report.latitude,
            longitude: report.longitude,
            municipality: report.municipality,
            imageBase64: report.image_base64,
          }),
        });
      } catch (emailErr) {
        console.error("Email notification failed:", emailErr);
      }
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
        <div className="w-10 h-10 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-28 pb-12 px-4 relative overflow-hidden bg-civic-bg">
      <div className="mesh-bg opacity-30" />
      
      <div className="relative max-w-7xl mx-auto animate-fade-in">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-12 border-b border-white/5 pb-10">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">Control Center</span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent italic">
              Admin Overview
            </h1>
          </div>
        </div>

        <div className="space-y-16">
          {/* Approvals View (Queue) - NOW AT TOP */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-bold text-white uppercase tracking-tight">Application Review</h3>
              </div>
              {analytics.pending > 0 && (
                <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase tracking-widest">
                  {analytics.pending} Waiting
                </span>
              )}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar p-1">
              {pendingReports.length === 0 ? (
                <div className="lg:col-span-3 glass-card p-12 text-center border-white/5 bg-white/[0.01]">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-4" />
                  <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">All Reports Handled</p>
                </div>
              ) : (
                pendingReports.map((report) => (
                  <div key={report.id} className="glass-card overflow-hidden group border-white/10 bg-white/[0.01] hover:bg-white/[0.03] transition-all">
                    <div className="flex flex-col">
                      <div 
                        className="w-full h-48 overflow-hidden relative cursor-pointer"
                        onClick={() => setPreviewImage(report.image_base64)}
                      >
                        <img src={report.image_base64} alt="Evidence" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        <div className="absolute inset-x-2 bottom-2 flex justify-end gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleApprove(report); }}
                            disabled={actionLoading === report.id}
                            className="w-10 h-10 rounded-xl bg-emerald-500 shadow-lg shadow-emerald-500/20 text-white flex items-center justify-center transition-all active:scale-90"
                          >
                            <Check className="w-5 h-5" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleReject(report); }}
                            disabled={actionLoading === report.id}
                            className="w-10 h-10 rounded-xl bg-red-500 shadow-lg shadow-red-500/20 text-white flex items-center justify-center transition-all active:scale-90"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                      <div className="p-5">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="text-xs font-bold text-white mb-0.5">{report.user_name}</p>
                            <p className="text-[10px] text-gray-500 font-medium line-clamp-1" title={report.full_address || report.municipality}>
                              {report.full_address || report.municipality || "Unknown"}
                            </p>
                          </div>
                        </div>
                        <p className="text-[11px] text-gray-400 italic line-clamp-2">"{report.description || "No description provided."}"</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: "Reports", value: allReports.length, icon: trendingUp, color: "primary" },
              { label: "Waiting", value: analytics.pending, icon: Clock, color: "amber" },
              { label: "Approved", value: analytics.approved, icon: CheckCircle2, color: "emerald" },
              { label: "Total Payouts", value: `$${analytics.totalRewards / 10}`, icon: Gift, color: "accent" },
            ].map((stat, i) => (
              <div key={i} className="glass-card p-6 bg-white/[0.01] hover:bg-white/[0.03] transition-colors border-white/5">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-2 rounded-xl bg-${stat.color === 'accent' ? 'accent-500/10' : (stat.color === 'emerald' ? 'emerald-500/10' : (stat.color === 'amber' ? 'amber-500/10' : 'primary-500/10'))}`}>
                    {stat.icon && <stat.icon className={`w-4 h-4 text-${stat.color === 'primary' ? 'primary-400' : (stat.color === 'amber' ? 'amber-400' : (stat.color === 'emerald' ? 'emerald-400' : 'accent-400'))}`} />}
                  </div>
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{stat.label}</span>
                </div>
                <p className="text-3xl font-civic-display font-extrabold text-white">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 glass-card p-8 bg-white/[0.01] border-white/5">
              <div className="flex items-center gap-3 mb-8">
                <TrendingUp className="w-5 h-5 text-primary-400" />
                <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Activity Over Time</h3>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.timelineData}>
                    <defs>
                      <linearGradient id="colorReports" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 10}} dy={15} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 10}} dx={-10} />
                    <Tooltip contentStyle={CustomTooltipStyle} />
                    <Area type="monotone" dataKey="reports" stroke="#22c55e" fillOpacity={1} fill="url(#colorReports)" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-8 bg-white/[0.01] border-white/5 flex flex-col">
              <div className="flex items-center gap-3 mb-8">
                <PieChartIcon className="w-5 h-5 text-accent-400" />
                <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Status Quota</h3>
              </div>
              <div className="flex-1 min-h-[250px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.statusData}
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={8}
                      dataKey="value"
                      stroke="none"
                    >
                      {analytics.statusData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CustomTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Legend Center Piece */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <p className="text-2xl font-black text-white">{allReports.length}</p>
                    <p className="text-[10px] text-gray-600 uppercase font-black">Total</p>
                  </div>
                </div>
              </div>
              <div className="flex justify-center gap-4 mt-4">
                {analytics.statusData.map((entry, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{backgroundColor: PIE_COLORS[i]}}></span>
                    <span className="text-[10px] font-bold text-gray-500 uppercase">{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

            {/* Regional Bar Chart - NOW INTEGRATED WITH CHARTS */}
            <div className="glass-card p-8 border-white/5 bg-white/[0.01]">
              <div className="flex items-center gap-3 mb-8">
                <MapIcon className="w-5 h-5 text-primary-400" />
                <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Regional Distribution</h3>
              </div>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.municipalityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 9}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 10}} dx={-10} />
                    <Tooltip contentStyle={CustomTooltipStyle} cursor={{fill: 'rgba(255,255,255,0.02)'}} />
                    <Bar dataKey="total" fill="#22c55e" radius={[10, 10, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {previewImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-8 animate-fade-in" 
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-full max-h-full">
            <img src={previewImage} alt="Analysis view" className="max-w-full max-h-[85vh] rounded-3xl object-contain shadow-huge border border-white/10" />
            <button 
              onClick={() => setPreviewImage(null)} 
              className="absolute -top-6 -right-6 w-14 h-14 bg-white/10 border border-white/10 backdrop-blur-3xl rounded-full flex items-center justify-center hover:bg-white/20 transition-all shadow-2xl"
            >
              <X className="w-8 h-8 text-white" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const trendingUp = TrendingUp;
const history = HistoryIcon;
