'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const { user, accessToken, isInitialized } = useAuthStore();

  useEffect(() => {
    if (isInitialized) {
      if (accessToken && user) {
        router.replace('/closet');
      } else {
        router.replace('/login');
      }
    }
  }, [isInitialized, accessToken, user, router]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 text-amber-400 animate-spin mb-2" />
      <span className="text-xs text-text-muted">Loading Wearlo Digital Closet...</span>
    </div>
  );
}
