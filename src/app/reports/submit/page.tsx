"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { convertToBase64, validateImageFile } from "@/lib/utils/image";
import { getCurrentPosition, reverseGeocode } from "@/lib/utils/geocoding";
import { collection, addDoc, doc, updateDoc, increment, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import LocationPicker from "@/components/map/LocationPicker";
import { 
  Camera, 
  MapPin, 
  Map as MapIcon, 
  FileText, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  X,
  Navigation
} from "lucide-react";

export default function SubmitReportPage() {
  const { user, userData, loading: authLoading } = useAuth();
  const router = useRouter();
  const [latitude, setLatitude] = useState(10.8505);
  const [longitude, setLongitude] = useState(76.2711);
  const [locationDisplay, setLocationDisplay] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/login");
      } else if (userData?.role === "admin") {
        router.push("/admin");
      }
    }
  }, [user, userData, authLoading, router]);

  const handleGetLocation = async () => {
    setGeoLoading(true);
    setError("");
    try {
      const pos = await getCurrentPosition();
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setLatitude(lat);
      setLongitude(lng);
      const geo = await reverseGeocode(lat, lng);
      setMunicipality(geo.municipality);
      setLocationDisplay(geo.display);
    } catch (err: any) {
      setError("Could not get your location. Please select manually on the map.");
    } finally {
      setGeoLoading(false);
    }
  };

  const handleLocationChange = async (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    const geo = await reverseGeocode(lat, lng);
    setMunicipality(geo.municipality);
    setLocationDisplay(geo.display);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImageFile(file, 2);
    if (validationError) {
      setError(validationError);
      return;
    }
    setImageFile(file);
    const base64 = await convertToBase64(file);
    setImagePreview(base64);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !imageFile) return;

    setLoading(true);
    setError("");
    try {
      const base64 = await convertToBase64(imageFile);

      await addDoc(collection(db, "reports"), {
        user_id: user.uid,
        user_name: userData?.name || "Anonymous",
        user_email: userData?.email || "",
        image_base64: base64,
        latitude,
        longitude,
        description,
        status: "pending",
        submitted_at: Timestamp.now(),
        verified_at: null,
        municipality,
        full_address: locationDisplay,
        reward_given: false,
      });

      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        reports_submitted: increment(1),
      });

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit report.");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden bg-civic-bg">
        <div className="mesh-bg opacity-30" />
        
        <div className="glass-card p-12 text-center max-w-lg animate-fade-in shadow-glass-lg relative z-10">
          <div className="w-24 h-24 bg-primary-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-primary-500/20 shadow-xl shadow-primary-500/10">
            <CheckCircle2 className="w-12 h-12 text-primary-400" />
          </div>
          <h2 className="text-3xl font-bold mb-4 tracking-tight">Report Sent!</h2>
          <p className="text-gray-400 mb-10 text-lg">
            We are now checking your report. You will get <span className="text-primary-400 font-bold">$1.00</span> once approved.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => { setSuccess(false); setImageFile(null); setImagePreview(""); setDescription(""); }} 
              className="btn-secondary px-8"
            >
              New Submission
            </button>
            <button 
              onClick={() => router.push("/reports")} 
              className="btn-primary px-8"
            >
              View My Reports
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-28 pb-12 px-4 relative overflow-hidden bg-civic-bg">
      <div className="mesh-bg" />
      
      <div className="relative max-w-3xl mx-auto animate-fade-in">
        <div className="mb-10 text-center sm:text-left">
          <h1 className="text-4xl lg:text-5xl font-extrabold mb-4 tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            New Report
          </h1>
          <p className="text-gray-400 text-lg font-medium">Report litter near you and help your community.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Evidence Card */}
          <div className="glass-card p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-primary-500/10 border border-primary-500/20">
                <Camera className="w-5 h-5 text-primary-400" />
              </div>
              <h2 className="text-lg font-bold">Step 1: Photo</h2>
            </div>

            <div className="relative group">
              {imagePreview ? (
                <div className="relative rounded-2xl overflow-hidden border border-white/10 group shadow-glass-md">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-80 object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => { setImageFile(null); setImagePreview(""); }}
                      className="p-4 bg-red-500/90 text-white rounded-full hover:bg-red-500 active:scale-95 transition-all shadow-xl"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-white/10 rounded-2xl cursor-pointer hover:border-primary-500/50 hover:bg-white/5 transition-all group/upload shadow-glass-sm translate-z-0">
                  <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover/upload:scale-110 group-hover/upload:bg-primary-500/10 transition-all">
                    <Camera className="w-8 h-8 text-gray-500 group-hover/upload:text-primary-400" />
                  </div>
                  <span className="text-sm font-bold text-gray-400">Click to upload photo</span>
                  <span className="text-xs text-gray-500 mt-2 font-medium">JPEG, PNG or WebP (Max 2MB)</span>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* Location Card */}
          <div className="glass-card p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-accent-500/10 border border-accent-500/20">
                  <MapPin className="w-5 h-5 text-accent-400" />
                </div>
                <h2 className="text-lg font-bold">Step 2: Location</h2>
              </div>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={geoLoading}
                className="flex items-center gap-2 text-sm text-accent-400 hover:text-accent-300 font-bold transition-all px-4 py-2 rounded-xl border border-accent-500/20 hover:bg-accent-500/10"
              >
                {geoLoading ? (
                  <Navigation className="w-4 h-4 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
                {geoLoading ? "Detecting..." : "Auto-Detect"}
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 mb-6 shadow-glass-md">
              <LocationPicker
                latitude={latitude}
                longitude={longitude}
                onLocationChange={handleLocationChange}
              />
            </div>

            {locationDisplay && (
              <div className="p-4 rounded-xl bg-accent-500/5 border border-accent-500/20 mb-6 animate-fade-in">
                <div className="flex items-start gap-3">
                  <MapIcon className="w-4 h-4 text-accent-400 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-accent-400 uppercase tracking-widest mb-1">Area: {municipality}</p>
                    <p className="text-sm text-gray-300 font-medium leading-relaxed">{locationDisplay}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2">Latitude</label>
                <input 
                  type="number" 
                  step="any" 
                  value={latitude} 
                  onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)} 
                  className="input-field !py-3 text-sm font-mono" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2">Longitude</label>
                <input 
                  type="number" 
                  step="any" 
                  value={longitude} 
                  onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)} 
                  className="input-field !py-3 text-sm font-mono" 
                />
              </div>
            </div>
          </div>

          {/* Details Card */}
          <div className="glass-card p-8 font-inter">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-gray-400/10 border border-white/10">
                <FileText className="w-5 h-5 text-gray-400" />
              </div>
              <h2 className="text-lg font-bold">Step 3: Details</h2>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the observation (e.g., scale of litter, notable landmarks)..."
              rows={4}
              className="input-field resize-none text-[15px] font-medium leading-relaxed"
            />
          </div>

          {error && (
            <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3 animate-fade-in shadow-lg">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <p className="text-sm font-bold">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !imageFile}
            className="btn-primary w-full h-16 text-lg flex items-center justify-center gap-3 active:scale-95 hover:shadow-glass-lg"
          >
            {loading ? (
              <Navigation className="w-6 h-6 animate-spin" />
            ) : (
              <Send className="w-6 h-6" />
            )}
            <span className="font-bold">{loading ? "Sending..." : "Send Report"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
