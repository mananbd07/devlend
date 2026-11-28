import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ToastContainer } from "@/components/ToastContainer";
import { DevLendProvider } from "@/context/DevLendContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DevLend — Community Tech-Hardware & Compute Lending",
  description:
    "Peer-to-peer GPU, Robotics, VR/AR, QA Device, and Creator Gear lending with conflict-free scheduling and 4-stage verified handover escrow.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <DevLendProvider>
          <Navbar />
          <main className="flex-1 pb-12">{children}</main>
          <Footer />
          <ToastContainer />
        </DevLendProvider>
      </body>
    </html>
  );
}
