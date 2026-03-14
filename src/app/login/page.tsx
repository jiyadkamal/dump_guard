"use client";

import { useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { useRouter } from "next/navigation";
import { 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck,
  Chrome,
  Github,
  Trophy,
  Leaf
} from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const { signInGoogle, signInEmail, signUpEmail } = useAuth();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        await signInEmail(email, password);
      } else {
        await signUpEmail(email, password, name);
      }
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      await signInGoogle();
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Google sign-in failed.");
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-civic-bg relative overflow-hidden">
      {/* Mesh Background */}
      <div className="mesh-bg opacity-30" />
      
      {/* Left side: Branding/Visuals (Hidden on mobile) */}
      <div className="hidden lg:flex flex-col justify-between p-16 relative overflow-hidden bg-civic-darker/40 border-r border-white/5">
        <div className="absolute inset-0 z-0">
          <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-primary-500/10 rounded-full blur-[100px] animate-pulse-slow" />
          <div className="absolute bottom-[20%] left-[-10%] w-80 h-80 bg-accent-500/10 rounded-full blur-[80px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 bg-primary-500/10 rounded-2xl flex items-center justify-center border border-primary-500/20">
              <ShieldCheck className="w-7 h-7 text-primary-400" />
            </div>
            <span className="text-3xl font-civic-display font-extrabold tracking-tight text-white italic">CleanWatch</span>
          </div>
          
          <h2 className="text-6xl font-extrabold leading-tight tracking-tight mb-8 bg-gradient-to-br from-white to-gray-500 bg-clip-text text-transparent">
            Let's Keep Our<br />
            City Clean.
          </h2>
          <p className="text-xl text-gray-500 font-medium max-w-md">
            The easiest way to report litter and earn rewards for your community.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-6">
          <div className="glass-card p-6 bg-white/[0.02]">
            <Trophy className="w-6 h-6 text-primary-400 mb-4" />
            <h4 className="text-white font-bold mb-1">Earn Credit</h4>
            <p className="text-xs text-gray-500 font-medium">Contribute to earn points and climb the community board.</p>
          </div>
          <div className="glass-card p-6 bg-white/[0.02]">
            <Leaf className="w-6 h-6 text-accent-400 mb-4" />
            <h4 className="text-white font-bold mb-1">Eco-System</h4>
            <p className="text-xs text-gray-500 font-medium">Verified reporting that leads to real environmental impact.</p>
          </div>
        </div>
      </div>

      {/* Right side: Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 relative z-10">
        <div className="w-full max-w-md space-y-8 animate-fade-in mb-24">
          <div className="text-center sm:text-left">
            <h3 className="text-3xl font-extrabold tracking-tight text-white mb-3 italic">
              {isLogin ? "Welcome Back" : "Join CleanWatch"}
            </h3>
            <p className="text-gray-500 font-medium">
              {isLogin ? "Log in to start reporting." : "Create an account to help your community."}
            </p>
          </div>

          <div className="space-y-4">
            <button 
              onClick={handleGoogle} 
              className="w-full h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center gap-3 text-white font-bold hover:bg-white/10 hover:border-white/20 transition-all active:scale-[0.98]"
            >
              <Chrome className="w-5 h-5" />
              Login with Google
            </button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-white/5"></span></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-civic-bg px-4 text-gray-600 font-black tracking-widest">Or Internal ID</span></div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2">Display Name</label>
                <div className="relative">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Citizen Name"
                    className="input-field !pl-14"
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@nexus.com"
                  className="input-field !pl-14"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2">Security Key</label>
              <div className="relative">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field !pl-14"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                />
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold flex items-center gap-3 animate-slide-up">
                <AlertCircle className="w-5 h-5 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full h-14 text-lg flex items-center justify-center gap-2 group shadow-xl"
            >
              <span className="font-bold">{isLogin ? "Login" : "Create Account"}</span>
              {loading ? (
                <ShieldCheck className="w-6 h-6 animate-spin" />
              ) : (
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              )}
            </button>
          </form>

          <div className="text-center pt-4">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-gray-500 hover:text-white transition-colors text-sm font-medium"
            >
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <span className="text-primary-400 font-bold underline decoration-primary-500/30 underline-offset-4">
                {isLogin ? "Sign up" : "Login here"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer link for mobile */}
      <div className="lg:hidden absolute bottom-8 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-[0.3em] text-gray-700">
        CleanWatch Protocol © 2026
      </div>
    </div>
  );
}
