'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../context/CrmContext';
import { CrmSidebar } from '../../components/crm/CrmSidebar';
import { DispositionModal } from '../../components/crm/DispositionModal';
import BinaryLoadingCircle from '../../components/BinaryLoadingCircle';
import styles from './sales.module.css';
import { RefreshCw } from 'lucide-react';

type StatusBreakdown = Record<string, number>;

interface DashboardStats {
  totalLeads: number;
  todayLeads: number;
  todayContacted?: number;
  converted: number;
  interested?: number;
  followUp?: number;
  conversionRate: string;
  statusBreakdown: StatusBreakdown;
  recentActivity: {
    _id: string;
    name: string;
    phone: string;
    course?: string;
    source?: string;
    status: string;
    updatedAt: string;
    statusUpdatedByName?: string;
    assignedAgentName?: string;
    lastContactedAt?: string;
  }[];
  myAssignedCount?: number;
  scope?: string;
  serverTime?: string;
}

const STATUS_COLORS: Record<string, string> = {
  new: 'var(--status-new)',
  contacted: 'var(--status-contacted)',
  interested: 'var(--status-interested)',
  follow_up: 'var(--status-follow-up)',
  converted: 'var(--status-converted)',
  not_interested: 'var(--status-not-interested)',
  no_answer: 'var(--status-no-answer)',
  invalid: 'var(--status-invalid)',
};

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  interested: 'Interested',
  follow_up: 'Follow Up',
  converted: 'Converted',
  not_interested: 'Not Interested',
  no_answer: 'No Answer',
  invalid: 'Invalid',
};

function formatRelativeTime(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    const now = Date.now();
    const d = new Date(dateStr).getTime();
    const diffSec = Math.floor((now - d) / 1000);
    if (diffSec < 10) return 'Just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '—';
  }
}

function teamLabel(user: { role?: string; department?: string; salesTeam?: string }): string {
  if (user.role === 'super_admin') return 'Super admin';
  if (user.department === 'CSM' || user.salesTeam === 'CSM') return 'CSM (senior sales)';
  if (user.department === 'Lead Generation' || user.salesTeam === 'Lead Generation') return 'Lead generation';
  return 'BDA';
}

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div className={styles.stat}>
      <div className={styles.statLabel}>{label}</div>
      <div className={styles.statValue}>{value}</div>
      {note && <div className={styles.statNote}>{note}</div>}
    </div>
  );
}

export default function SalesDashboardPage() {
  const { crmUser, loading } = useCrm();
  const router = useRouter();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [fetching, setFetching] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [scope, setScope] = useState<'all' | 'my'>('all');

  // Lead for disposition modal if opened directly from dashboard
  const [dispositionLead, setDispositionLead] = useState<any | null>(null);

  useEffect(() => {
    if (!loading && !crmUser) {
      router.replace('/sales/login');
    }
  }, [loading, crmUser, router]);

  const loadStats = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setFetching(true);
      setIsSyncing(true);
      try {
        const res = await fetch(`/api/crm/dashboard?scope=${scope}`, { credentials: 'include' });
        const data = await res.json();
        if (data.success) {
          setStats(data.stats);
          setLastSyncedAt(new Date());
        }
      } catch (err) {
        console.error('Failed to load dashboard stats:', err);
      } finally {
        if (!isBackground) setFetching(false);
        setTimeout(() => setIsSyncing(false), 500);
      }
    },
    [scope]
  );

  // Initial load
  useEffect(() => {
    if (crmUser) {
      loadStats(false);
    }
  }, [crmUser, loadStats]);

  // Real-time automatic polling every 4 seconds + tab focus/visibility listener
  useEffect(() => {
    if (!crmUser) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadStats(true);
      }
    };

    const handleFocus = () => {
      loadStats(true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    const intervalId = setInterval(() => {
      loadStats(true);
    }, 4000);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [crmUser, loadStats]);

  const handleSaveDisposition = async (leadId: string, status: any, note: string) => {
    const res = await fetch(`/api/crm/leads/${leadId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status, note }),
    });
    const data = await res.json();
    if (data.success) {
      loadStats(true);
    }
  };

  if (loading || !crmUser) {
    return (
      <div className={styles.loadingScreen}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading..." />
      </div>
    );
  }

  const assignedCount = stats?.myAssignedCount ?? 0;

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.pageTitle}>Sales dashboard</h1>
            <p className={styles.pageMeta}>
              <strong>{crmUser.name}</strong>, {teamLabel(crmUser)}
              {lastSyncedAt && <> · Updated {lastSyncedAt.toLocaleTimeString()}</>}
            </p>
          </div>

          <div className={styles.headerControls}>
            <div className={styles.segmented} role="group" aria-label="Which leads to count">
              <button
                type="button"
                onClick={() => setScope('all')}
                aria-pressed={scope === 'all'}
                className={`${styles.segmentBtn} ${scope === 'all' ? styles.segmentBtnActive : ''}`}
              >
                All leads
              </button>
              <button
                type="button"
                onClick={() => setScope('my')}
                aria-pressed={scope === 'my'}
                className={`${styles.segmentBtn} ${scope === 'my' ? styles.segmentBtnActive : ''}`}
              >
                Assigned to me ({assignedCount})
              </button>
            </div>

            <button
              type="button"
              onClick={() => loadStats(false)}
              disabled={fetching}
              className={styles.secondaryBtn}
            >
              <RefreshCw size={14} className={isSyncing || fetching ? styles.spin : undefined} />
              Refresh
            </button>

            <Link href="/sales/leads" className={styles.primaryBtn}>
              Open calling queue
            </Link>
          </div>
        </div>

        <div className={styles.statRow}>
          <Stat
            label={scope === 'all' ? 'All leads' : 'Leads assigned to you'}
            value={stats?.totalLeads ?? '—'}
          />
          <Stat label="New today" value={stats?.todayLeads ?? '—'} />
          <Stat
            label="Interested or follow-up"
            value={stats ? (stats.interested || 0) + (stats.followUp || 0) : '—'}
            note={`${stats?.interested || 0} interested, ${stats?.followUp || 0} follow-up`}
          />
          <Stat
            label="Converted"
            value={stats?.converted ?? '—'}
            note={`${stats?.conversionRate ?? 0}% conversion rate`}
          />
        </div>

        <div className={styles.panelGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Leads by status</h2>
              <span className={styles.panelNote}>Select a status to open those leads</span>
            </div>

            {stats ? (
              Object.keys(STATUS_LABELS).map((key) => {
                const count = stats.statusBreakdown[key] || 0;
                const total = stats.totalLeads || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <Link key={key} href={`/sales/leads?status=${key}`} className={styles.breakdownRow}>
                    <span className={styles.breakdownLabel}>{STATUS_LABELS[key]}</span>
                    <span className={styles.bar}>
                      <span
                        className={styles.barFill}
                        style={{ display: 'block', width: `${pct}%`, background: STATUS_COLORS[key] }}
                      />
                    </span>
                    <span className={styles.breakdownCount}>
                      {count}
                      <span className={styles.breakdownPct}>{pct}%</span>
                    </span>
                  </Link>
                );
              })
            ) : (
              <div className={styles.emptyText}>{fetching ? 'Loading...' : 'No lead data found.'}</div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Recent updates</h2>
              <span className={styles.panelNote}>Calls and status changes by the team</span>
            </div>

            {stats?.recentActivity && stats.recentActivity.length > 0 ? (
              stats.recentActivity.map((lead) => {
                const updater = lead.statusUpdatedByName || lead.assignedAgentName;
                const color = STATUS_COLORS[lead.status] || 'var(--text-muted)';
                return (
                  <div key={lead._id} className={styles.activityRow}>
                    <div className={styles.activityMain}>
                      <div>
                        <span className={styles.activityName}>{lead.name}</span>
                        {lead.source && (
                          <span className={styles.activitySource}>{lead.source.replace('_', ' ')}</span>
                        )}
                      </div>
                      <div className={styles.activityDetail}>
                        <a href={`tel:${lead.phone}`}>{lead.phone}</a>
                        {lead.course && <span className={styles.activityCourse}>· {lead.course}</span>}
                      </div>
                    </div>

                    <div className={styles.activitySide}>
                      <div className={styles.activityStatusLine}>
                        <span className={styles.statusText} style={{ color }}>
                          <span className={styles.statusDot} aria-hidden="true" />
                          {STATUS_LABELS[lead.status] || lead.status}
                        </span>
                        <button
                          type="button"
                          title="Log call disposition"
                          onClick={() => setDispositionLead(lead)}
                          className={styles.rowAction}
                        >
                          Log call
                        </button>
                      </div>
                      <div className={styles.activityWho}>
                        {updater && (
                          <>
                            by <strong>{updater}</strong> ·{' '}
                          </>
                        )}
                        {formatRelativeTime(lead.updatedAt)}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className={styles.emptyText}>{fetching ? 'Loading...' : 'No activity logged yet.'}</div>
            )}
          </section>
        </div>
      </main>

      {dispositionLead && (
        <DispositionModal
          lead={dispositionLead}
          onClose={() => setDispositionLead(null)}
          onSave={handleSaveDisposition}
        />
      )}
    </div>
  );
}
