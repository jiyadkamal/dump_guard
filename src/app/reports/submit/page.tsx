"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { convertToBase64, validateImageFile } from "@/lib/utils/image";
import { getCurrentPosition, reverseGeocode } from "@/lib/utils/geocoding";
import { collection, addDoc, doc, updateDoc, increment, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import LocationPicker from "@/components/map/LocationPicker";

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
        reward_given: false,
      });

      // Increment reports_submitted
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
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-card p-10 text-center max-w-md animate-fade-in">
          <div className="w-20 h-20 bg-primary-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-3">Report Submitted!</h2>
          <p className="text-gray-400 mb-6">
            Your report has been submitted for verification. You'll earn 10 points once approved.
          </p>
          <div className="flex gap-4 justify-center">
            <button onClick={() => { setSuccess(false); setImageFile(null); setImagePreview(""); setDescription(""); }} className="btn-secondary">
              Submit Another
            </button>
            <button onClick={() => router.push("/reports")} className="btn-primary">
              My Reports
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4 relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-[400px] h-[400px] bg-primary-500/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Report Littering</h1>
          <p className="text-gray-400">Upload evidence and mark the location. Help keep your city clean.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Image Upload */}
          <div className="glass-card p-6">
            <label className="block text-sm font-semibold text-gray-200 mb-3">📸 Photo Evidence</label>
            <div className="relative">
              {imagePreview ? (
                <div className="relative group">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-64 object-cover rounded-xl border border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => { setImageFile(null); setImagePreview(""); }}
                    className="absolute top-3 right-3 w-8 h-8 bg-red-500/80 hover:bg-red-500 rounded-lg flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-white/10 rounded-xl cursor-pointer hover:border-primary-500/50 hover:bg-white/5 transition-all">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-gray-500 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm text-gray-400">Click to upload photo (max 2MB)</span>
                  <span className="text-xs text-gray-500 mt-1">JPEG, PNG, or WebP</span>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-semibold text-gray-200">📍 Location</label>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={geoLoading}
                className="text-sm text-primary-400 hover:text-primary-300 font-medium transition-colors flex items-center gap-1.5"
              >
                {geoLoading ? (
                  <>
                    <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Detecting...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    Use My Location
                  </>
                )}
              </button>
            </div>

            <LocationPicker
              latitude={latitude}
              longitude={longitude}
              onLocationChange={handleLocationChange}
            />

            {locationDisplay && (
              <div className="mt-3 p-3 rounded-lg bg-white/5 border border-white/10">
                <p className="text-xs text-gray-400">{locationDisplay}</p>
                <p className="text-xs text-primary-400 mt-1 font-medium">Municipality: {municipality}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Latitude</label>
                <input type="number" step="any" value={latitude} onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)} className="input-field text-sm" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Longitude</label>
                <input type="number" step="any" value={longitude} onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)} className="input-field text-sm" />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="glass-card p-6">
            <label className="block text-sm font-semibold text-gray-200 mb-3">📝 Description (Optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you observed..."
              rows={3}
              className="input-field resize-none"
            />
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !imageFile}
            className="btn-primary w-full text-lg py-4"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                Submitting Report...
              </span>
            ) : (
              "Submit Report"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
