'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const user = db.getCurrentUser();
    if (user) {
      if (user.role === 'admin') router.push('/admin/users');
      else router.push('/dashboard');
    } else {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className="flex-column items-center justify-center h-screen">
      <p className="text-muted animate-pulse">Cargando Compliance Portal...</p>
      <style jsx>{`
        .h-screen { height: 100vh; }
        .items-center { align-items: center; }
        .justify-center { justify-content: center; }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
      `}</style>
    </div>
  );
}
