import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/hooks/useAuth";
import Navbar from "@/components/ui/Navbar";

export const metadata: Metadata = {
  title: "CleanWatch - Report Littering, Earn Rewards",
  description:
    "CleanWatch is a civic reporting platform where citizens can report littering in public places. Submit evidence, get verified, and earn rewards for keeping your city clean.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AuthProvider>
          <Navbar />
          <main className="min-h-screen pt-16">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
