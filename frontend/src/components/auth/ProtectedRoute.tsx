'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCRM } from '@/context/CRMContext';
import BrandLoader from '@/components/crm/BrandLoader';

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, authReady } = useCRM();
  const router = useRouter();

   useEffect(() => {
    if (authReady && !user) {
      router.push("/login")
      // window.location.href = 'https://www.itsoftlab360.com/login';
    }
  }, [authReady, user, router]);

  if (!authReady) {
    return <BrandLoader message="Loading workspace..." />;
  }

  if (!user) return null;

  return <>{children}</>;
}