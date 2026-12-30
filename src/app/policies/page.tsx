import React from "react";
import type { Metadata } from "next";
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Navbar } from "@/components/shared/navbar";
import HomeNavbarBrand from "../components/home-navbar-brand";
import { canonicalUrl } from "@/lib/seo";
import {
  SettingsSectionHeader,
  SettingsSectionList,
  SettingsSectionItemLink,
} from "../settings/components/settings-section";

export const metadata: Metadata = {
  title: "Policies | Saltong Hub",
  description:
    "Read Saltong Hub’s privacy policy, cookie policy, terms of service, and how we use AI.",
  openGraph: {
    title: "Policies - Saltong Hub",
    description: "Review our policies and terms for using Saltong Hub.",
    type: "website",
    url: canonicalUrl("/policies"),
  },
};

export default function PoliciesPage() {
  return (
    <>
      <Navbar>
        <HomeNavbarBrand />
      </Navbar>
      <main className="dark:from-background dark:via-muted/60 dark:to-muted/80 relative flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-[#f8fafc] via-[#e0e7ef] to-[#f1f5f9] py-0 sm:py-8">
        <Card className="sm:bg-background w-full rounded-none bg-none pb-0 sm:mx-4 sm:max-w-xl sm:rounded-lg">
          <CardHeader>
            <CardTitle className="text-2xl tracking-tighter">
              Policies
            </CardTitle>
            <CardDescription className="-mt-1">
              Read our policies and learn how we use AI
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col px-0">
            <SettingsSectionHeader>Policies</SettingsSectionHeader>
            <SettingsSectionList>
              <SettingsSectionItemLink href="/policies/privacy">
                Privacy Policy
              </SettingsSectionItemLink>
              <SettingsSectionItemLink href="/policies/cookies">
                Cookie Policy
              </SettingsSectionItemLink>
              <SettingsSectionItemLink href="/policies/terms">
                Terms and Conditions
              </SettingsSectionItemLink>
              <SettingsSectionItemLink href="/policies/ai">
                How we use AI
              </SettingsSectionItemLink>
            </SettingsSectionList>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
