'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
import { LeaderboardStats } from '../../../components/crm/LeaderboardStats';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import styles from '../sales.module.css';
import { Trophy, RefreshCw } from 'lucide-react';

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
      <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading..." />
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        {/* Header */}
        <div className={styles.headerRow}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <Trophy size={24} color="#ea580c" />
              <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1c1917', margin: 0, letterSpacing: '-0.02em' }}>
                Sales &amp; Calling Leaderboard
              </h1>
            </div>
            <p style={{ fontSize: '13px', color: '#78716c', margin: '4px 0 0' }}>
              Real-time daily outreach metrics and conversion rankings across BDA, CSM, and Lead Generation teams
            </p>
          </div>

          <button
            onClick={loadLeaderboard}
            disabled={fetching}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 16px',
              background: '#ffffff',
              border: '1px solid #e7e5e4',
              borderRadius: '10px',
              color: '#ea580c',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(234, 88, 12, 0.06)',
            }}
          >
            <RefreshCw size={14} style={{ animation: fetching ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>
        </div>

        {fetching && rankings.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#78716c' }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 12px', display: 'block', color: '#ea580c' }} />
            Calculating rankings...
          </div>
        ) : (
          <LeaderboardStats
            rankings={rankings}
            topCounselor={topCounselor}
            totalCallsToday={totalCallsToday}
            teamBreakdown={teamBreakdown}
          />
        )}
      </main>

      <style jsx global>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
