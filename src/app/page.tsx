"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import Link from "next/link";
import { 
  Camera, 
  ShieldCheck, 
  Trophy, 
  ArrowRight, 
  MapPin, 
  CheckCircle2, 
  Users, 
  Zap,
  Leaf
} from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

function TiltCard({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["17.5deg", "-17.5deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-17.5deg", "17.5deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateY,
        rotateX,
        transformStyle: "preserve-3d",
      }}
      className={`relative ${className}`}
    >
      <div 
        style={{ 
          transform: "translateZ(50px)",
          transformStyle: "preserve-3d"
        }}
        className="h-full w-full"
      >
        {children}
      </div>
    </motion.div>
  );
}

function FloatingOrb({ className = "", delay = 0 }: { className?: string, delay?: number }) {
  return (
    <motion.div
      animate={{
        y: [0, -20, 0],
        x: [0, 15, 0],
        scale: [1, 1.1, 1],
      }}
      transition={{
        duration: 8,
        repeat: Infinity,
        ease: "easeInOut",
        delay
      }}
      className={`absolute rounded-full blur-[100px] pointer-events-none ${className}`}
    />
  );
}

export default function HomePage() {
  const { user, userData, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user && userData?.role === "admin") {
      router.push("/admin");
    }
  }, [user, userData, authLoading, router]);

  if (!authLoading && user && userData?.role === "admin") return null;

  return (
    <div className="relative overflow-hidden bg-civic-bg min-h-screen">
      {/* Dynamic Background */}
      <div className="mesh-bg" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <FloatingOrb className="top-[-10%] right-[-5%] w-[600px] h-[600px] bg-primary-500/10" />
        <FloatingOrb className="bottom-[10%] left-[-5%] w-[500px] h-[500px] bg-accent-500/10" delay={2} />
        <FloatingOrb className="top-[40%] left-[20%] w-[300px] h-[300px] bg-primary-500/5" delay={1} />
      </div>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="section-container flex flex-col items-center justify-center text-center min-vh-90">
          <div className="mt-12 animate-fade-in">
            <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 mb-10 group cursor-default">
              <Zap className="w-4 h-4 text-primary-400 fill-primary-400 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-primary-400 uppercase tracking-[0.2em]">Help Your Community</span>
            </div>

            <h1 className="text-6xl sm:text-7xl lg:text-8xl font-extrabold leading-[1.1] mb-8 bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
              Clean Cities,<br />
              <span className="text-primary-500">Earn Rewards.</span>
            </h1>

            <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed font-medium">
              Join thousands of citizens making a real-world impact. Report local issues, 
              get verified by authorities, and earn exclusive civic reward points.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              {user ? (
                <Link href="/reports/submit" className="btn-primary group h-14 flex items-center px-10">
                  <span>Report Littering</span>
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
              ) : (
                <Link href="/login" className="btn-primary group h-14 flex items-center px-10">
                  <span>Get Started Now</span>
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
              )}
              <a href="#how-it-works" className="btn-secondary h-14 flex items-center px-10">
                Explore Platform
              </a>
            </div>

            {/* Quick Stats Overlay */}
            <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {[
                { label: "Community", icon: Users, value: "12k+" },
                { label: "Eco-Friendly", icon: Leaf, value: "100%" },
                { label: "Verified", icon: ShieldCheck, value: "Active" },
                { label: "Rewards", icon: Trophy, value: "Live" },
              ].map((item, i) => (
                <div key={i} className="glass-card p-4 bg-white/[0.02] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-white">{item.value}</p>
                    <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="section-container relative">
          <div className="text-center mb-20 animate-slide-up">
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">Our Process</h2>
            <p className="text-gray-400 max-w-2xl mx-auto font-medium">
              We've made it easy to help your city in three simple steps.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-10 perspective-1000">
            {[
              {
                icon: Camera,
                title: "Take a Photo",
                desc: "Snap a picture of the litter you found in your neighborhood.",
                color: "primary",
                step: "Step 1"
              },
              {
                icon: ShieldCheck,
                title: "We Verify",
                desc: "Our team quickly checks your report to confirm the cleanup.",
                color: "accent",
                step: "Step 2"
              },
              {
                icon: Trophy,
                title: "Earn Rewards",
                desc: "Get points for every report that gets approved.",
                color: "primary",
                step: "Step 3"
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30, rotateX: -10 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
              >
                <TiltCard>
                  <div className="glass-card p-10 flex flex-col group h-full">
                    <div className="flex items-center justify-between mb-8">
                      <div className={`w-16 h-16 rounded-2xl bg-${item.color}-500/10 flex items-center justify-center text-${item.color}-400 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-xl shadow-${item.color}-950/20`}>
                        <item.icon className="w-8 h-8" />
                      </div>
                      <span className="text-xs font-black text-white/10 uppercase tracking-[0.3em] font-civic-display">{item.step}</span>
                    </div>
                    <h3 className="text-2xl font-bold mb-4">{item.title}</h3>
                    <p className="text-gray-400 leading-relaxed text-sm font-medium">{item.desc}</p>
                    
                    {/* Inner 3D depth element */}
                    <div className="mt-8 pt-8 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity" style={{ transform: "translateZ(30px)" }}>
                      <span className="text-xs font-bold text-gray-500 tracking-wider">LEARN MORE —</span>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Trust Factors */}
        <section className="bg-white/[0.01] border-y border-white/5 py-24">
          <div className="section-container">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 text-center md:text-left">
              {[
                { icon: MapPin, title: "Precision", text: "High-accuracy geolocation tracking." },
                { icon: CheckCircle2, title: "Integrity", text: "Fraud-resistant reporting system." },
                { icon: Users, title: "Impact", text: "Join 50+ active municipalities." },
                { icon: Leaf, title: "Sustainability", text: "Building a greener local future." },
              ].map((feat, i) => (
                <div key={i} className="flex flex-col md:flex-row gap-4 items-center md:items-start group transition-all">
                  <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary-500/20 group-hover:border-primary-500/30 transition-all">
                    <feat.icon className="w-6 h-6 text-gray-400 group-hover:text-primary-400 transition-colors" />
                  </div>
                  <div>
                    <h4 className="font-bold text-lg mb-1">{feat.title}</h4>
                    <p className="text-sm text-gray-500 font-medium">{feat.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="section-container mb-12">
          <div className="glass-card p-12 lg:p-24 relative overflow-hidden text-center">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent-500/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2" />
            
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-4xl lg:text-5xl font-bold mb-8 tracking-tight">
                Ready to become a local hero?
              </h2>
              <p className="text-gray-400 text-lg mb-12 font-medium">
                Download the platform, start reporting today, and watch your community transform.
              </p>
              {user ? (
                <Link href="/reports/submit" className="btn-primary inline-flex items-center h-14 px-12">
                  Submit Your First Report
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              ) : (
                <Link href="/login" className="btn-primary inline-flex items-center h-14 px-12">
                  Create Your Account
                  <ArrowRight className="w-5 h-5 ml-3" />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-16 bg-civic-darker/30">
          <div className="section-container">
            <div className="flex flex-col lg:flex-row justify-between items-center gap-12">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-500/10 rounded-xl flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-primary-500" />
                </div>
                <span className="text-2xl font-bold text-white tracking-tight">CleanWatch</span>
              </div>
              
              <div className="flex gap-10">
                <Link href="/" className="text-sm text-gray-500 hover:text-white transition-colors font-medium">Architecture</Link>
                <Link href="/" className="text-sm text-gray-500 hover:text-white transition-colors font-medium">Privacy Policy</Link>
                <Link href="/" className="text-sm text-gray-500 hover:text-white transition-colors font-medium">Community API</Link>
                <Link href="/" className="text-sm text-gray-500 hover:text-white transition-colors font-medium">Terms</Link>
              </div>

              <div className="text-sm text-gray-600 font-medium">
                © 2026 CleanWatch. All rights reserved.
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
