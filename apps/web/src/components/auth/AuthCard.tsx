"use client";

import type { ReactNode } from "react";
import Link from "next/link";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen grid place-items-center px-4 py-10">
      <div className="panel auth-card w-full max-w-xl p-8 fade-in">
        <Link href="/" className="uhuru-auth-logo" aria-label="Uhuru">
          <img src="/brand/uhuru-logo.png" alt="Uhuru" className="uhuru-logo" />
        </Link>
        <h1 className="page-title">{title}</h1>
        <p className="page-sub mb-6">{subtitle}</p>
        {children}
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-[var(--color-navy)]">
          Back to Uhuru
        </Link>
      </div>
    </div>
  );
}

export function EntraSetupNote() {
  return (
    <div className="auth-note">
      <p className="font-semibold text-[var(--color-navy)]">Connect Microsoft Entra ID</p>
      <p>
        Register a Single-page application in Entra ID with redirect URI
        {" "}
        <code>/auth/callback/</code>
        . Supported accounts should include the Dillon Morgan work emails people use to create
        an account. Entra emails the verification or sign-in code.
      </p>
      <p>
        Azure Container Apps supplies <code>ENTRA_CLIENT_ID</code> at runtime through
        {" "}
        <code>/config.json</code>
        . For local development set <code>NEXT_PUBLIC_ENTRA_CLIENT_ID</code> and optionally
        {" "}
        <code>NEXT_PUBLIC_ENTRA_TENANT_ID</code> or a CIAM
        {" "}
        <code>NEXT_PUBLIC_ENTRA_AUTHORITY</code>.
      </p>
      <p>
        To deliver invitation email, add the Microsoft Graph delegated permission
        {" "}
        <code>Mail.Send</code>
        {" "}
        and grant admin consent. Then sign in with Microsoft before you add or invite a user.
      </p>
    </div>
  );
}
