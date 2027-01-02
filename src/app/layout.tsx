import React from "react";
import type { Metadata, Viewport } from "next";
import { DM_Sans as FontSans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AccountSync } from "@/features/account/account-sync";
import { SESSION_HINT_SCRIPT } from "@/features/account/session-hint";
import { AppSidebar } from "@/components/shared/app-sidebar";
const fontSans = FontSans({
  subsets: ["latin"],
  variable: "--font-sans",
});
import { VercelToolbar } from "@vercel/toolbar/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { ReactQueryClientProvider } from "@/components/providers/react-query-client-providers";
import GoogleAdSense from "@/components/ads/adsense";
import { ConsentManager } from "./consent-manager";
import { SITE_URL } from "@/lib/seo";
import { GlassDistortionFilterDefs } from "@/components/shared/glass-distortion-filter";
import { AppFooter } from "@/components/shared/app-footer";

const APP_NAME = "Saltong Hub";
const APP_TITLE_TEMPLATE = "%s | Saltong Hub";
const APP_DESCRIPTION = "The place for Filipino word games";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: APP_NAME,
  title: {
    default: APP_NAME,
    template: APP_TITLE_TEMPLATE,
  },
  description: APP_DESCRIPTION,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Saltong Hub",
    title: {
      default: APP_NAME,
      template: APP_TITLE_TEMPLATE,
    },
    url: SITE_URL,
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#252827",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const shouldInjectToolbar = process.env.NODE_ENV === "development";

  return (
    <html lang="en" suppressHydrationWarning>
      <GoogleAnalytics gaId="G-Q2M6YCF07C" />
      <GoogleAdSense />

      <body
        className={cn("bg-background font-sans antialiased", fontSans.variable)}
      >
        <script dangerouslySetInnerHTML={{ __html: SESSION_HINT_SCRIPT }} />
        <GlassDistortionFilterDefs />
        <ConsentManager>
          <ReactQueryClientProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
            >
              <AccountSync />
              <SidebarProvider>
                <AppSidebar />
                <div className="flex min-h-dvh w-full flex-col">
                  <div className="flex w-full flex-1 flex-col">{children}</div>
                  <AppFooter />
                </div>
              </SidebarProvider>
              <Toaster richColors />
            </ThemeProvider>
            {shouldInjectToolbar && <VercelToolbar />}
          </ReactQueryClientProvider>
        </ConsentManager>
      </body>
    </html>
  );
}
