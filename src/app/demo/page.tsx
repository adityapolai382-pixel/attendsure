'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DemoIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/demo/teacher');
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="font-mono text-xs font-bold animate-pulse text-stone-500">
        Loading Upasthiti Demo Hub...
      </div>
    </div>
  );
}
