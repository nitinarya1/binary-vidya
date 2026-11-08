'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
import styles from '../sales-tools.module.css';
import { RefreshCw } from 'lucide-react';

interface Agent {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  salesTeam?: string;
  teamStatus?: string;
  role: string;
  createdAt: string;
}

const TEAM_OPTIONS = [
  {
    id: 'BDA',
    name: 'BDA',
    fullName: 'Business Development Associate',
    description: 'Student admissions, counselling calls and direct course enrolments.',
  },
  {
    id: 'Lead Generation',
    name: 'Lead Generation',
    fullName: 'Lead Generation Specialist',
    description: 'Prospecting, outbound enquiries and finding interested students.',
  },
  {
    id: 'CSM',
    name: 'CSM (Senior Sales)',
    fullName: 'Customer Success Manager / Senior Sales',
    description: 'Senior salesperson for high-value admissions, learner guidance and corporate accounts.',
  },
];

export default function TeamPage() {
  const { crmUser, loading } = useCrm();
  const router = useRouter();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [fetching, setFetching] = useState(true);
  const [teamFilter, setTeamFilter] = useState<'all' | 'BDA' | 'Lead Generation' | 'CSM'>('all');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', team: 'BDA' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    if (!loading) {
      if (!crmUser) router.replace('/sales/login');
      else if (crmUser.role !== 'super_admin') router.replace('/sales');
    }
  }, [loading, crmUser, router]);

  const loadAgents = async () => {
    setFetching(true);
    try {
      const res = await fetch('/api/crm/team', { credentials: 'include' });
      const data = await res.json();
      if (data.success) setAgents(data.agents || []);
    } catch {}
    setFetching(false);
  };

  useEffect(() => {
    if (crmUser?.role === 'super_admin') loadAgents();
  }, [crmUser]);

  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setFormError('Name, email, and password are required.');
      return;
    }
    setSubmitting(true);
    setFormError('');

    try {
      const res = await fetch('/api/crm/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setFormSuccess(data.message || 'Agent added!');
        setForm({ name: '', email: '', phone: '', password: '', team: 'BDA' });
        setShowForm(false);
        await loadAgents();
        setTimeout(() => setFormSuccess(''), 4000);
      } else {
        setFormError(data.message || 'Failed to add agent.');
      }
    } catch {
      setFormError('Network error.');
    }
    setSubmitting(false);
  };

  const handleUpdateTeam = async (agentId: string, newTeam: string) => {
    try {
      const res = await fetch(`/api/crm/team/${agentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ team: newTeam }),
      });
      const data = await res.json();
      if (data.success) {
        setAgents((prev) =>
          prev.map((a) => (a._id === agentId ? { ...a, department: newTeam, salesTeam: newTeam } : a))
        );
      }
    } catch {}
  };

  const handleRemove = async (agentId: string, agentName: string) => {
    if (!confirm(`Remove ${agentName} from the sales team?`)) return;
    try {
      const res = await fetch(`/api/crm/team/${agentId}`, { method: 'DELETE', credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setAgents((prev) => prev.filter((a) => a._id !== agentId));
      }
    } catch {}
  };

  if (loading || !crmUser) {
    return <div className={styles.loadingScreen}>Loading team...</div>;
  }

  const teamOf = (a: Agent) =>
    a.department || a.salesTeam || (a.role === 'super_admin' ? 'super_admin' : 'BDA');

  const visibleAgents = agents.filter((a) => teamFilter === 'all' || teamOf(a) === teamFilter);

  const filters = [
    { id: 'all', label: 'All', count: agents.length },
    {
      id: 'BDA',
      label: 'BDA',
      count: agents.filter(
        (a) =>
          a.department === 'BDA' ||
          a.salesTeam === 'BDA' ||
          (!a.department && a.role !== 'super_admin')
      ).length,
    },
    {
      id: 'Lead Generation',
      label: 'Lead Generation',
      count: agents.filter(
        (a) => a.department === 'Lead Generation' || a.salesTeam === 'Lead Generation'
      ).length,
    },
    {
      id: 'CSM',
      label: 'CSM (Senior Sales)',
      count: agents.filter((a) => a.department === 'CSM' || a.salesTeam === 'CSM').length,
    },
  ];

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        <div className={styles.pageHead}>
          <div>
            <h1 className={styles.pageTitle}>Sales team</h1>
            <p className={styles.pageIntro}>
              {agents.length} member{agents.length !== 1 ? 's' : ''} across BDA, Lead Generation and CSM.
            </p>
          </div>

          <div className={styles.headActions}>
            <button
              type="button"
              onClick={loadAgents}
              className={styles.iconBtn}
              title="Refresh list"
              aria-label="Refresh list"
            >
              <RefreshCw size={15} className={fetching ? styles.spinning : undefined} />
            </button>
            <button type="button" onClick={() => setShowForm(!showForm)} className={styles.primaryBtn}>
              {showForm ? 'Close form' : 'Add member'}
            </button>
          </div>
        </div>

        {formSuccess && <div className={styles.noticeSuccess}>{formSuccess}</div>}

        {showForm && (
          <section className={`${styles.panel} ${styles.panelBody}`}>
            <h2 className={`${styles.panelTitle} ${styles.spacedTitle}`}>Add team member</h2>
            <form onSubmit={handleAddAgent} className={styles.form}>
              <div className={styles.formGrid}>
                <div>
                  <label className={styles.label} htmlFor="agent-name">
                    Full name <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="agent-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Priya Verma"
                    className={styles.input}
                  />
                </div>
                <div>
                  <label className={styles.label} htmlFor="agent-email">
                    Email <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="agent-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="agent@binaryvidya.com"
                    className={styles.input}
                  />
                </div>
                <div>
                  <label className={styles.label} htmlFor="agent-phone">
                    Phone number
                  </label>
                  <input
                    id="agent-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className={styles.input}
                  />
                </div>
                <div>
                  <label className={styles.label} htmlFor="agent-password">
                    Password <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="agent-password"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Set temporary password"
                    className={styles.input}
                  />
                </div>
              </div>

              <fieldset className={styles.fieldset}>
                <legend className={styles.label}>
                  Team <span className={styles.required}>*</span>
                </legend>
                <div className={styles.teamOptions}>
                  {TEAM_OPTIONS.map((t) => {
                    const isSelected = form.team === t.id;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => setForm({ ...form, team: t.id })}
                        aria-pressed={isSelected}
                        className={`${styles.teamOption} ${isSelected ? styles.teamOptionSelected : ''}`}
                      >
                        <span className={styles.teamOptionHead}>
                          <span className={styles.radioDot} />
                          <span className={styles.teamOptionName}>{t.id}</span>
                          <span className={styles.teamOptionFull}>{t.fullName}</span>
                        </span>
                        <span className={styles.teamOptionDesc}>{t.description}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {formError && <div className={`${styles.noticeError} ${styles.flush}`}>{formError}</div>}

              <p className={styles.formHint}>
                When you save, the new member gets a welcome email with their login email, password and the sales
                login link.
              </p>

              <div className={styles.formActions}>
                <button type="submit" disabled={submitting} className={styles.primaryBtn}>
                  {submitting ? 'Creating...' : `Save ${form.team} member`}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className={styles.secondaryBtn}>
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <div className={styles.filters} role="tablist">
          {filters.map((f) => {
            const active = teamFilter === f.id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={active}
                key={f.id}
                onClick={() => setTeamFilter(f.id as any)}
                className={`${styles.filterBtn} ${active ? styles.filterBtnActive : ''}`}
              >
                {f.label}
                <span className={styles.filterCount}>{f.count}</span>
              </button>
            );
          })}
        </div>

        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className={styles.panelTitle}>Agents ({visibleAgents.length})</h2>
            <span className={styles.panelNote}>All agents can update leads and generate links.</span>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Phone</th>
                  <th>Team</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th className={styles.alignRight}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fetching ? (
                  <tr>
                    <td colSpan={6} className={styles.emptyCell}>
                      Loading team members...
                    </td>
                  </tr>
                ) : agents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles.emptyCell}>
                      No agents yet. Use &quot;Add member&quot; to register one.
                    </td>
                  </tr>
                ) : (
                  visibleAgents.map((agent) => {
                    const currentTeam =
                      agent.department && ['BDA', 'Lead Generation', 'CSM'].includes(agent.department)
                        ? agent.department
                        : agent.salesTeam && ['BDA', 'Lead Generation', 'CSM'].includes(agent.salesTeam)
                        ? agent.salesTeam
                        : agent.role === 'super_admin'
                        ? 'Super Admin'
                        : 'BDA';

                    const isAdmin = agent.role === 'super_admin';
                    const isCsm = currentTeam === 'CSM';
                    const isLeadGen = currentTeam === 'Lead Generation';
                    const roleTagClass = isAdmin
                      ? styles.tag
                      : isCsm
                      ? styles.tagCsm
                      : isLeadGen
                      ? styles.tagLeadGen
                      : styles.tagBda;

                    return (
                      <tr key={agent._id}>
                        <td>
                          <div className={styles.cellMain}>{agent.name}</div>
                          <div className={styles.cellSub}>{agent.email}</div>
                        </td>
                        <td>{agent.phone || '-'}</td>
                        <td>
                          {isAdmin ? (
                            'Executive'
                          ) : (
                            <select
                              value={currentTeam}
                              onChange={(e) => handleUpdateTeam(agent._id, e.target.value)}
                              title="Change team"
                              aria-label={`Team for ${agent.name}`}
                              className={styles.teamSelect}
                            >
                              <option value="BDA">BDA</option>
                              <option value="Lead Generation">Lead Generation</option>
                              <option value="CSM">CSM (Senior)</option>
                            </select>
                          )}
                        </td>
                        <td>
                          <span className={roleTagClass}>{isAdmin ? 'Super Admin' : currentTeam || 'BDA'}</span>
                        </td>
                        <td>{agent.createdAt ? new Date(agent.createdAt).toLocaleDateString() : '-'}</td>
                        <td className={styles.alignRight}>
                          {!isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleRemove(agent._id, agent.name)}
                              className={styles.textBtnDanger}
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
