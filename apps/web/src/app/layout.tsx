import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import localFont from "next/font/local";
import { AzureRuntime } from "@/components/azure/AzureRuntime";
import { BuildRefresh } from "@/components/BuildRefresh";
import { AuthProvider } from "@/lib/auth";
import { ToastHost } from "@/components/ui";
import "./globals.css";

function readBuildId() {
  try {
    return readFileSync(join(process.cwd(), "public", "build-id.txt"), "utf8").trim() || "dev";
  } catch {
    return "dev";
  }
}

const body = localFont({
  src: "../fonts/manrope-latin.woff2",
  weight: "400 700",
  variable: "--font-body",
  display: "swap",
});

const display = localFont({
  src: [
    { path: "../fonts/poppins-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/poppins-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/poppins-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});

export function generateMetadata(): Metadata {
  return {
    title: "Uhuru | Turn Projects Into Business Outcomes",
    description:
      "Uhuru gives organizations one intelligent platform to plan, prioritize, govern, and deliver their entire project portfolio.",
    other: {
      "uhuru-build-id": readBuildId(),
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${display.variable} antialiased`}>
        <AzureRuntime>
          <AuthProvider>
            <BuildRefresh />
            {children}
            <ToastHost />
          </AuthProvider>
        </AzureRuntime>
      </body>
    </html>
  );
}
