"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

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
        .map((doc) => ({ id: doc.id, ...doc.data() } as Report))
        .sort((a, b) => {
          const timeA = a.submitted_at?.toMillis?.() || 0;
          const timeB = b.submitted_at?.toMillis?.() || 0;
          return timeB - timeA;
        });
      setReports(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case "approved": return "✅";
      case "rejected": return "❌";
      default: return "⏳";
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-[400px] h-[400px] bg-accent-500/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-4xl mx-auto">
        {/* Header with stats */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">My Reports</h1>
            <p className="text-gray-400 text-sm">Track the status of your submitted reports</p>
          </div>
          <div className="flex gap-3">
            <div className="glass-card px-4 py-2 text-center">
              <p className="text-2xl font-bold text-primary-400">{userData?.reports_submitted || 0}</p>
              <p className="text-xs text-gray-400">Submitted</p>
            </div>
            <div className="glass-card px-4 py-2 text-center">
              <p className="text-2xl font-bold text-emerald-400">{userData?.reports_approved || 0}</p>
              <p className="text-xs text-gray-400">Approved</p>
            </div>
            <div className="glass-card px-4 py-2 text-center">
              <p className="text-2xl font-bold text-amber-400">{userData?.reward_points || 0}</p>
              <p className="text-xs text-gray-400">Points</p>
            </div>
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-xl font-semibold mb-2">No Reports Yet</h3>
            <p className="text-gray-400 mb-6">Start by submitting your first littering report.</p>
            <button onClick={() => router.push("/reports/submit")} className="btn-primary">
              Submit a Report
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {reports.map((report) => (
              <div key={report.id} className="glass-card p-5 hover:bg-white/[0.07] transition-all duration-300">
                <div className="flex flex-col sm:flex-row gap-5">
                  {/* Image */}
                  <div
                    className="w-full sm:w-32 h-32 rounded-xl overflow-hidden cursor-pointer flex-shrink-0 border border-white/10"
                    onClick={() => setPreviewImage(report.image_base64)}
                  >
                    <img
                      src={report.image_base64}
                      alt="Report evidence"
                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{statusIcon(report.status)}</span>
                        <span className={
                          report.status === "approved" ? "status-approved" :
                          report.status === "rejected" ? "status-rejected" : "status-pending"
                        }>
                          {report.status}
                        </span>
                      </div>
                      {report.reward_given && (
                        <span className="text-xs text-primary-400 font-semibold bg-primary-500/10 px-2 py-1 rounded-full">
                          +10 pts
                        </span>
                      )}
                    </div>
                    {report.description && (
                      <p className="text-gray-300 text-sm mb-2 line-clamp-2">{report.description}</p>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span>📍 {report.municipality || "Unknown"}</span>
                      <span>📅 {report.submitted_at?.toDate?.()?.toLocaleDateString() || "—"}</span>
                      <span>🌐 {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[80vh]">
            <img src={previewImage} alt="Full preview" className="max-w-full max-h-[80vh] rounded-2xl object-contain" />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 w-10 h-10 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
            >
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
