"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCRM } from '@/context/CRMContext';
import BrandLoader from '@/components/crm/BrandLoader';

export default function RootPage() {
  const { user, authReady } = useCRM();
  const router = useRouter();

  useEffect(() => {
    if (authReady) {
      if (user) {
        const orgId = user.organizationId || 'orgA';
        router.replace(`/org/${orgId}/dashboard`);
      } else {
        router.push("/login")
        // window.location.href = 'https://www.itsoftlab360.com/login';
      }
    }
  }, [user, authReady, router]);

  return <BrandLoader message="Redirecting..." />;
}
