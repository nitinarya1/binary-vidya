'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MyLearningDashboardPage from '../my-learning/page';

export default function LMSPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/my-learning');
  }, [router]);

  return <MyLearningDashboardPage />;
}
