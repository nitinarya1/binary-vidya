'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
import { LeaderboardStats } from '../../../components/crm/LeaderboardStats';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import styles from '../sales.module.css';
import { RefreshCw } from 'lucide-react';

export default function LeaderboardPage() {
  const { crmUser, loading } = useCrm();
  const router = useRouter();

  const [rankings, setRankings] = useState<any[]>([]);
  const [topCounselor, setTopCounselor] = useState<any | null>(null);
  const [totalCallsToday, setTotalCallsToday] = useState(0);
  const [teamBreakdown, setTeamBreakdown] = useState<any>({
    BDA: { totalCalls: 0, conversions: 0, members: 0 },
    CSM: { totalCalls: 0, conversions: 0, members: 0 },
    'Lead Generation': { totalCalls: 0, conversions: 0, members: 0 },
  });
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !crmUser) {
      router.replace('/sales/login');
    }
  }, [loading, crmUser, router]);

  const loadLeaderboard = useCallback(async () => {
    setFetching(true);
    try {
      const res = await fetch('/api/crm/stats/leaderboard', { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setRankings(data.rankings || []);
        setTopCounselor(data.topCounselor || null);
        setTotalCallsToday(data.totalCallsToday || 0);
        if (data.teamBreakdown) setTeamBreakdown(data.teamBreakdown);
      }
    } catch (err) {
      console.error('Failed to load leaderboard stats:', err);
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (crmUser) {
      loadLeaderboard();
      const interval = setInterval(loadLeaderboard, 8000);
      return () => clearInterval(interval);
    }
  }, [crmUser, loadLeaderboard]);

  if (loading || !crmUser) {
    return (
      <div className={styles.loadingScreen}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading..." />
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.pageTitle}>Leaderboard</h1>
            <p className={styles.pageMeta}>
              Today&apos;s calls and conversions for the BDA, CSM and lead generation teams.
            </p>
          </div>

          <button type="button" onClick={loadLeaderboard} disabled={fetching} className={styles.secondaryBtn}>
            <RefreshCw size={14} className={fetching ? styles.spin : undefined} />
            Refresh
          </button>
        </div>

        {fetching && rankings.length === 0 ? (
          <div className={styles.emptyText}>Loading rankings...</div>
        ) : (
          <LeaderboardStats
            rankings={rankings}
            topCounselor={topCounselor}
            totalCallsToday={totalCallsToday}
            teamBreakdown={teamBreakdown}
          />
        )}
      </main>
    </div>
  );
}
