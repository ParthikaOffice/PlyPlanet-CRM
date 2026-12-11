"use client";

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CRMProvider, useCRM } from '@/context/CRMContext';
import ShellLayout from './ShellLayout';
import BrandLoader from './BrandLoader';
function AuthGuard({ children }: { children: React.ReactNode }) {
const crm = useCRM();

const router = useRouter();

const pathname = usePathname();



useEffect(() => {
  // Wait until authentication is ready
  if (!crm.authReady) return;

  // User is not logged in
    if (!crm.user) {
      router.push("/login")
    // window.location.href = "https://www.itsoftlab360.com/login";
    return;
  }

  const userOrganizationId = crm.user.organizationId;

  // If organization ID is missing, logout/redirect
  if (!userOrganizationId) {
    router.push("/login")
    // window.location.href = "https://www.itsoftlab360.com/login";
    return;
  }
  // Redirect root or login to user's organization dashboard
  if (pathname === "/" || pathname === "/login") {
    router.replace(`/org/${userOrganizationId}/dashboard`);
    return;
  }

  // Extract organization from URL
  // /org/orgA/dashboard
  const pathParts = pathname.split("/").filter(Boolean);

  const urlOrganizationId =
    pathParts[0] === "org"
      ? pathParts[1]
      : undefined;

  // SECURITY:
  // User tries to access another organization
if (
    urlOrganizationId &&
    urlOrganizationId !== userOrganizationId
  ) {
    router.push("/login")
    // window.location.href = "https://www.itsoftlab360.com/login";
    return;
  }

}, [
  crm.authReady,
  crm.user,
  pathname,
  router,
]);

  // Show a loading spinner while auth is initialising (token refresh in progress)
  // This prevents the flash redirect to /login on page reload
  if (!crm.authReady) {
    return <BrandLoader message="Restoring your session" />;
  }

  // Auth is ready but user is not logged in — show brief spinner while navigating to login
  if (!crm.user && pathname !== '/login') {
    return <BrandLoader message="Powering up your dashboard" />;
  }

// Extract organization ID from current URL
const pathParts = pathname.split("/").filter(Boolean);

const urlOrganizationId =
  pathParts[0] === "org"
    ? pathParts[1]
    : undefined;

const userOrganizationId =
  crm.user?.organizationId;

// Don't render unauthorized organization content
if (
  crm.user &&
  urlOrganizationId &&
  userOrganizationId &&
  urlOrganizationId !== userOrganizationId
) {
  return null;
}
return <ShellLayout>{children}</ShellLayout>;
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <CRMProvider>
      <AuthGuard>{children}</AuthGuard>
    </CRMProvider>
  );
}
