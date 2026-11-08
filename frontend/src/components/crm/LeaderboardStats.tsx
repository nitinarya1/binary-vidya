'use client';

import React from 'react';
import styles from './CrmModal.module.css';

interface RankingItem {
  agentId: string;
  name: string;
  email: string;
  team: string;
  avatar?: string;
  callsToday: number;
  conversions: number;
}

interface LeaderboardStatsProps {
  rankings: RankingItem[];
  topCounselor: RankingItem | null;
  totalCallsToday: number;
  teamBreakdown: Record<string, { totalCalls: number; conversions: number; members: number }>;
}

export const LeaderboardStats: React.FC<LeaderboardStatsProps> = ({
  rankings,
  topCounselor,
  totalCallsToday,
  teamBreakdown,
}) => {
  const maxCalls = Math.max(...rankings.map((r) => r.callsToday), 1);

  return (
    <div className={styles.board}>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <div className={styles.statLabel}>Top counselor today</div>
          {topCounselor ? (
            <>
              <div className={styles.statName}>{topCounselor.name}</div>
              <div className={styles.statSub}>
                {topCounselor.team} · {topCounselor.email}
              </div>
              <div className={styles.statSub}>
                {topCounselor.callsToday} calls, {topCounselor.conversions} enrolled
              </div>
            </>
          ) : (
            <div className={styles.statSub}>No calls recorded today yet.</div>
          )}
        </div>

        <div className={styles.stat}>
          <div className={styles.statLabel}>Calls logged today</div>
          <div className={styles.statValue}>{totalCallsToday}</div>
          {Object.keys(teamBreakdown).length > 0 && (
            <ul className={styles.teamRows}>
              {Object.entries(teamBreakdown).map(([teamName, d]) => (
                <li key={teamName}>
                  <span>{teamName}</span>
                  <span>
                    {d.totalCalls} calls, {d.conversions} enrolled
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHead}>
          <h2>Counselor leaderboard</h2>
          <span>Ranked by calls logged today</span>
        </div>

        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.rank}>#</th>
                <th>Counselor</th>
                <th>Team</th>
                <th className={styles.num}>Calls</th>
                <th className={styles.num}>Enrolled</th>
                <th>Activity</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map((agent, index) => {
                const pct = Math.round((agent.callsToday / maxCalls) * 100);
                const isTop3 = index < 3;

                return (
                  <tr key={agent.agentId}>
                    <td className={styles.rank}>{index + 1}</td>
                    <td>
                      <div className={styles.agentName}>{agent.name}</div>
                      <div className={styles.agentEmail}>{agent.email}</div>
                    </td>
                    <td>{agent.team}</td>
                    <td className={styles.num}>{agent.callsToday}</td>
                    <td className={styles.num}>{agent.conversions}</td>
                    <td>
                      <div className={styles.bar} aria-hidden="true">
                        <div
                          className={`${styles.barFill} ${isTop3 ? styles.barTop : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
