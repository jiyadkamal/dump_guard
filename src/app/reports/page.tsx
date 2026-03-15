"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  MapPin, 
  ExternalLink, 
  Maximize2, 
  X,
  ClipboardList,
  Plus,
  Coins,
  History as HistoryIcon
} from "lucide-react";

interface Report {
  id: string;
  image_base64: string;
  latitude: number;
  longitude: number;
  description: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: any;
  municipality: string;
  reward_given: boolean;
}

export default function MyReportsPage() {
  const { user, userData, loading: authLoading } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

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

    const q = query(
      collection(db, "reports"),
      where("user_id", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const data = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Report))
        .sort((a, b) => {
          const timeA = a.submitted_at?.toMillis?.() || 0;
          const timeB = b.submitted_at?.toMillis?.() || 0;
          return timeB - timeA;
        });
      setReports(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, userData, authLoading, router]);

  const stats = useMemo(() => {
    return {
      total: reports.length,
      approved: reports.filter((r) => r.status === "approved").length,
      pending: reports.filter((r) => r.status === "pending").length,
      points: reports.filter((r) => r.status === "approved").length * 10,
    };
  }, [reports]);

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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl lg:text-5xl font-extrabold mb-4 tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent italic">
              My Reports
            </h1>
            <p className="text-gray-400 text-lg font-medium">Track your cleanup reports and rewards.</p>
          </div>
          <button 
            onClick={() => router.push("/reports/submit")}
            className="btn-primary group h-12 px-8 flex items-center gap-2 self-start md:self-auto"
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            <span>New Report</span>
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {[
            { label: "Total Reports", value: stats.total, icon: ClipboardList, color: "gray" },
            { label: "Earnings", value: `$${(stats.points / 10).toFixed(2)}`, icon: Coins, color: "primary" },
            { label: "Approved", value: stats.approved, icon: CheckCircle2, color: "emerald" },
            { label: "Pending", value: stats.pending, icon: Clock, color: "amber" },
          ].map((stat, i) => (
            <div key={i} className="glass-card p-6 bg-white/[0.02]">
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg bg-${stat.color}-500/10 border border-${stat.color}-500/20`}>
                  <stat.icon className={`w-4 h-4 text-${stat.color === 'gray' ? 'gray-400' : stat.color + '-400'}`} />
                </div>
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none">{stat.label}</p>
              </div>
              <p className="text-3xl font-bold bg-gradient-to-br from-white to-gray-400 bg-clip-text text-transparent">{stat.value}</p>
            </div>
          ))}
        </div>

        {reports.length === 0 ? (
          <div className="glass-card p-20 text-center animate-slide-up bg-white/[0.01]">
            <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <HistoryIcon className="w-10 h-10 text-gray-600" />
            </div>
            <h3 className="text-2xl font-bold mb-3 text-white">No Reports Found</h3>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto font-medium">
              You haven't submitted any reports yet. Help keep your city clean to start earning.
            </p>
            <button onClick={() => router.push("/reports/submit")} className="btn-secondary">
              File Your First Report
            </button>
          </div>
        ) : (
          <div className="grid gap-6">
            {reports.map((report) => (
              <div key={report.id} className="glass-card glass-card-hover overflow-hidden animate-slide-up group">
                <div className="flex flex-col lg:flex-row">
                  {/* Image Part */}
                  <div 
                    className="w-full lg:w-72 h-64 lg:h-auto flex-shrink-0 cursor-pointer relative overflow-hidden bg-black/50"
                    onClick={() => setPreviewImage(report.image_base64)}
                  >
                    <img 
                      src={report.image_base64} 
                      alt="Evidence photo" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                        <Maximize2 className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </div>

                  {/* Info Part */}
                  <div className="flex-1 p-8">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-2">
                        {report.status === "approved" ? (
                          <div className="status-approved">
                            <CheckCircle2 className="w-3 h-3 mr-1.5" />
                            Approved
                          </div>
                        ) : report.status === "rejected" ? (
                          <div className="status-rejected">
                            <XCircle className="w-3 h-3 mr-1.5" />
                            Rejected
                          </div>
                        ) : (
                          <div className="status-pending">
                            <Clock className="w-3 h-3 mr-1.5" />
                            Pending Review
                          </div>
                        )}
                        {report.reward_given && (
                          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-500/10 text-primary-400 text-xs font-bold border border-primary-500/20">
                            <Coins className="w-3 h-3" />
                            +$1.00
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
                        <Calendar className="w-3.5 h-3.5" />
                        {report.submitted_at?.toDate?.()?.toLocaleDateString() || "—"}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8 mb-8">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <MapPin className="w-4 h-4 text-accent-400" />
                          <span className="text-sm font-bold tracking-tight">{report.municipality || "Verification Pending"}</span>
                        </div>
                        {report.description && (
                          <p className="text-gray-300 text-sm font-medium leading-relaxed italic p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                            "{report.description}"
                          </p>
                        )}
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 font-mono text-[11px] text-gray-500">
                          <span>Latitude: {report.latitude.toFixed(4)}</span>
                          <span>Longitude: {report.longitude.toFixed(4)}</span>
                        </div>
                        <a 
                          href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=17/${report.latitude}/${report.longitude}`}
                          target="_blank" rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-accent-400 hover:bg-accent-500/10 hover:border-accent-500/30 transition-all active:scale-[0.98]"
                        >
                          <ExternalLink className="w-4 h-4" />
                          View on Map
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modern Modal Overlay */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in" 
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] animate-slide-up">
            <img 
              src={previewImage} 
              alt="Evidence spatial view" 
              className="max-w-full max-h-[85vh] rounded-3xl object-contain border border-white/10 shadow-huge" 
            />
            <button 
              onClick={() => setPreviewImage(null)} 
              className="absolute -top-4 -right-4 w-12 h-12 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-all shadow-xl"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
