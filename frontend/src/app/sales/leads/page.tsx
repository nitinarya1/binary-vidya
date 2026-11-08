'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
import { DispositionModal } from '../../../components/crm/DispositionModal';
import { SendLinkModal } from '../../../components/crm/SendLinkModal';
import { TemperatureBadge } from '../../../components/crm/TemperatureBadge';
import { CallbacksBadgeTab } from '../../../components/crm/CallbacksBadgeTab';
import { FollowUpSchedulerModal } from '../../../components/crm/FollowUpSchedulerModal';
import { ClaimOrReassignCell } from '../../../components/crm/ClaimOrReassignCell';
import { BulkActionBar } from '../../../components/crm/BulkActionBar';
import { LeadActivityDrawer } from '../../../components/crm/LeadActivityDrawer';
import { LeadFormModal, LeadFormData } from '../../../components/crm/LeadFormModal';
import {
  Search,
  Phone,
  Link as LinkIcon,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  X,
  MessageCircle,
  Eye,
  Edit3,
  Trash2,
} from 'lucide-react';
import styles from './leads.module.css';

type LeadStatus = 'new' | 'contacted' | 'interested' | 'follow_up' | 'converted' | 'not_interested' | 'no_answer' | 'invalid';

interface Lead {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  course?: string;
  collegeName?: string;
  year?: string;
  branch?: string;
  source: string;
  status: LeadStatus;
  statusUpdatedBy?: string;
  statusUpdatedByName?: string;
  statusUpdatedAt?: string;
  followUpAt?: string;
  temperature?: 'hot' | 'warm' | 'cold';
  callNotes?: {
    agentId: string;
    agentName: string;
    note: string;
    status: LeadStatus;
    followUpAt?: string;
    createdAt: string;
  }[];
  assignedTo?: string | null;
  assignedAgentName?: string;
  lastContactedAt?: string;
  paymentLinkSent?: boolean;
  createdAt: string;
}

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

const PRESET_COURSES = [
  'Full Stack Web Development (MERN)',
  'Frontend Mastery (React, Next.js, TS)',
  'Cloud Computing & DevOps',
  'Generative AI, LLMs & Prompt Engineering',
  'Data Science & Analytics',
  'Backend Architecture & System Design',
  'DSA & Placement Preparation',
  'General Career Guidance / Not Decided Yet',
];

const PRESET_YEARS = [
  '1st Year (Freshman)',
  '2nd Year (Sophomore)',
  '3rd Year (Pre-final)',
  '4th / Final Year',
  'Recent Graduate (Looking for Jobs)',
  'Working Professional / Career Switcher',
];

function toISODate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

export default function LeadsPage() {
  const { crmUser, loading } = useCrm();
  const router = useRouter();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [fetching, setFetching] = useState(true);

  // Filters State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days' | 'this_month' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isCallbacksDueToday, setIsCallbacksDueToday] = useState(false);

  // Callbacks Due Today count
  const [callbacksCount, setCallbacksCount] = useState(0);

  // Multi-select Checkbox State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Available options from DB
  const [availableColleges, setAvailableColleges] = useState<string[]>([]);
  const [availableCourses, setAvailableCourses] = useState<string[]>([]);
  const [availableAgents, setAvailableAgents] = useState<any[]>([]);

  // Modals & Drawer State
  const [dispositionLead, setDispositionLead] = useState<Lead | null>(null);
  const [sendLinkLead, setSendLinkLead] = useState<Lead | null>(null);
  const [followUpModalLead, setFollowUpModalLead] = useState<Lead | null>(null);
  const [drawerLeadId, setDrawerLeadId] = useState<string | null>(null);

  // View Switcher & Mobile Filters State
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setViewMode('cards');
    }
  }, []);

  useEffect(() => {
    if (!loading && !crmUser) router.replace('/sales/login');
  }, [loading, crmUser, router]);

  // Load available agents for assignment dropdowns
  const loadAgents = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/team', { credentials: 'include' });
      const data = await res.json();
      if (data.success && Array.isArray(data.agents)) {
        setAvailableAgents(data.agents);
      }
    } catch {}
  }, []);

  // Load Callbacks Today Count
  const loadCallbacksCount = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/leads/callbacks-today', { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setCallbacksCount(data.count || 0);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (crmUser) {
      loadAgents();
      loadCallbacksCount();
    }
  }, [crmUser, loadAgents, loadCallbacksCount]);

  // Handle Preset Date changes
  const handleDatePresetChange = (preset: typeof datePreset) => {
    setDatePreset(preset);
    const now = new Date();

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const today = toISODate(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'yesterday') {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const yesterday = toISODate(y);
      setStartDate(yesterday);
      setEndDate(yesterday);
    } else if (preset === '7days') {
      const past = new Date();
      past.setDate(past.getDate() - 7);
      setStartDate(toISODate(past));
      setEndDate(toISODate(now));
    } else if (preset === '30days') {
      const past = new Date();
      past.setDate(past.getDate() - 30);
      setStartDate(toISODate(past));
      setEndDate(toISODate(now));
    } else if (preset === 'this_month') {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(toISODate(firstOfMonth));
      setEndDate(toISODate(now));
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCourseFilter('all');
    setYearFilter('all');
    setCollegeFilter('');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setIsCallbacksDueToday(false);
  };

  const hasActiveFilters = useMemo(() => {
    return (
      search.trim() !== '' ||
      statusFilter !== 'all' ||
      courseFilter !== 'all' ||
      yearFilter !== 'all' ||
      collegeFilter.trim() !== '' ||
      datePreset !== 'all' ||
      startDate !== '' ||
      endDate !== '' ||
      isCallbacksDueToday
    );
  }, [search, statusFilter, courseFilter, yearFilter, collegeFilter, datePreset, startDate, endDate, isCallbacksDueToday]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (statusFilter !== 'all') count++;
    if (courseFilter !== 'all') count++;
    if (yearFilter !== 'all') count++;
    if (collegeFilter.trim()) count++;
    if (datePreset !== 'all' || startDate || endDate) count++;
    if (isCallbacksDueToday) count++;
    return count;
  }, [search, statusFilter, courseFilter, yearFilter, collegeFilter, datePreset, startDate, endDate, isCallbacksDueToday]);

  // Combined courses list
  const allCourseOptions = useMemo(() => {
    const set = new Set<string>(PRESET_COURSES);
    availableCourses.forEach((c) => {
      if (c && c.trim()) set.add(c.trim());
    });
    return Array.from(set);
  }, [availableCourses]);

  const loadLeads = useCallback(async () => {
    setFetching(true);
    try {
      if (isCallbacksDueToday) {
        const res = await fetch('/api/crm/leads/callbacks-today', { credentials: 'include' });
        const data = await res.json();
        if (data.success) {
          setLeads(data.leads || []);
          setTotal(data.count || 0);
        }
      } else {
        const params = new URLSearchParams({ limit: '100' });
        if (statusFilter !== 'all') params.set('status', statusFilter);
        if (courseFilter !== 'all') params.set('course', courseFilter);
        if (yearFilter !== 'all') params.set('year', yearFilter);
        if (collegeFilter.trim()) params.set('college', collegeFilter.trim());
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
        if (search.trim()) params.set('search', search.trim());

        const res = await fetch(`/api/crm/leads?${params.toString()}`, { credentials: 'include' });
        const data = await res.json();
        if (data.success) {
          setLeads(data.leads || []);
          setTotal(data.total || 0);
          if (Array.isArray(data.availableColleges) && data.availableColleges.length > 0) {
            setAvailableColleges(data.availableColleges);
          }
          if (Array.isArray(data.availableCourses) && data.availableCourses.length > 0) {
            setAvailableCourses(data.availableCourses);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
    }
    setFetching(false);
  }, [isCallbacksDueToday, statusFilter, courseFilter, yearFilter, collegeFilter, startDate, endDate, search]);

  useEffect(() => {
    if (crmUser) {
      const timer = setTimeout(loadLeads, 250);
      return () => clearTimeout(timer);
    }
  }, [crmUser, loadLeads]);

  // Single-lead action handlers
  const handleSaveDisposition = async (leadId: string, status: LeadStatus, note: string) => {
    if (status === 'follow_up') {
      const targetLead = leads.find((l) => l._id === leadId);
      if (targetLead) {
        setDispositionLead(null);
        setFollowUpModalLead(targetLead);
        return;
      }
    }

    const res = await fetch(`/api/crm/leads/${leadId}/disposition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status, note }),
    });
    const data = await res.json();
    if (data.success) {
      loadLeads();
      loadCallbacksCount();
    }
  };

  const handleSaveScheduledFollowUp = async (leadId: string, status: string, note: string, followUpAt: string) => {
    const res = await fetch(`/api/crm/leads/${leadId}/disposition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status, note, followUpAt }),
    });
    const data = await res.json();
    if (data.success) {
      loadLeads();
      loadCallbacksCount();
    }
  };

  const handleClaim = async (leadId: string) => {
    const res = await fetch(`/api/crm/leads/${leadId}/claim`, {
      method: 'POST',
      credentials: 'include',
    });
    const data = await res.json();
    if (data.success) {
      loadLeads();
    }
  };

  const handleReassign = async (leadId: string, agentId: string, agentName: string) => {
    const res = await fetch(`/api/crm/leads/${leadId}/reassign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ agentId, agentName }),
    });
    const data = await res.json();
    if (data.success) {
      loadLeads();
    }
  };

  // Bulk Operations
  const handleToggleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l._id));
    }
  };

  const handleToggleSelectRow = (leadId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleBulkAssign = async (agentId: string, agentName: string) => {
    const res = await fetch('/api/crm/leads/bulk-assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ leadIds: selectedIds, agentId, agentName }),
    });
    const data = await res.json();
    if (data.success) {
      setSelectedIds([]);
      loadLeads();
    }
  };

  const handleBulkStatus = async (status: string) => {
    const res = await fetch('/api/crm/leads/bulk-status', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ leadIds: selectedIds, status }),
    });
    const data = await res.json();
    if (data.success) {
      setSelectedIds([]);
      loadLeads();
      loadCallbacksCount();
    }
  };

  // Lead Create / Edit State & Handlers
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const handleOpenCreateModal = () => {
    setEditingLead(null);
    setLeadModalOpen(true);
  };

  const handleOpenEditModal = (lead: Lead, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingLead(lead);
    setLeadModalOpen(true);
  };

  const handleSaveLead = async (formData: LeadFormData): Promise<boolean> => {
    try {
      if (formData._id) {
        // Edit mode
        const res = await fetch(`/api/crm/leads/${formData._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          loadLeads();
          return true;
        } else {
          alert(data.message || 'Failed to update lead');
          return false;
        }
      } else {
        // Create mode
        const res = await fetch('/api/crm/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
          loadLeads();
          return true;
        } else {
          alert(data.message || 'Failed to create lead');
          return false;
        }
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred while saving lead');
      return false;
    }
  };

  const handleDeleteLead = async (leadId: string, leadName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete lead "${leadName}"? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/crm/leads/${leadId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        setLeads((prev) => prev.filter((l) => l._id !== leadId));
        setSelectedIds((prev) => prev.filter((id) => id !== leadId));
        setTotal((prev) => Math.max(0, prev - 1));
      } else {
        alert(data.message || 'Failed to delete lead');
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting lead');
    }
  };

  const handleBulkDelete = async () => {
    try {
      const res = await fetch('/api/crm/leads/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ leadIds: selectedIds }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedIds([]);
        loadLeads();
        loadCallbacksCount();
      } else {
        alert(data.message || 'Failed to delete selected leads');
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting selected leads');
    }
  };

  const handleWhatsAppClick = (lead: Lead, e: React.MouseEvent) => {
    e.stopPropagation();
    const cleanPhone = lead.phone.replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    const text = encodeURIComponent(
      `Hi ${lead.name}, this is regarding your inquiry for ${lead.course || 'the course'} at Binary Vidya. When is a good time to connect for a quick 5-min counselling call?`
    );
    window.open(`https://wa.me/${phoneWithCountry}?text=${text}`, '_blank');
  };

  if (loading || !crmUser) {
    return (
      <div className={styles.loadingScreen}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading..." />
      </div>
    );
  }

  const isSuperAdmin = crmUser.role === 'super_admin' || crmUser.email === 'aryar0779@gmail.com';

  const statusClass = (status: string) =>
    `${styles.statusBadge} ${styles[`status_${status}`] || ''}`;

  const fieldClass = (base: string, active: boolean, extra = '') =>
    `${base} ${active ? styles.fieldActive : ''} ${extra}`;

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        {/* Header */}
        <div className={styles.headerRow}>
          <div className={styles.headerTitleBox}>
            <h1 className={styles.pageTitle}>Leads</h1>
            <p className={styles.pageSubtitle}>
              Showing <strong>{leads.length}</strong> of <strong>{total}</strong> leads. Leads from every counsellor are listed here.
            </p>
          </div>

          <div className={styles.headerActions}>
            <div className={styles.viewSwitcher} role="group" aria-label="View">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`${styles.viewSwitcherBtn} ${viewMode === 'cards' ? styles.viewSwitcherBtnActive : ''}`}
                aria-pressed={viewMode === 'cards'}
              >
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`${styles.viewSwitcherBtn} ${viewMode === 'table' ? styles.viewSwitcherBtnActive : ''}`}
                aria-pressed={viewMode === 'table'}
              >
                Table
              </button>
            </div>

            <CallbacksBadgeTab
              count={callbacksCount}
              isActive={isCallbacksDueToday}
              onClick={() => setIsCallbacksDueToday(!isCallbacksDueToday)}
            />

            <button type="button" onClick={loadLeads} disabled={fetching} className={styles.btnSecondary}>
              <RefreshCw size={14} className={fetching ? styles.spin : undefined} />
              Refresh
            </button>

            <button type="button" onClick={handleOpenCreateModal} className={styles.btnPrimary}>
              Add lead
            </button>
          </div>
        </div>

        {/* Filters (collapsible on phones) */}
        <div className={styles.filterCard}>
          <button
            type="button"
            className={styles.filterToggleBar}
            onClick={() => setFiltersOpen(!filtersOpen)}
            aria-expanded={filtersOpen}
          >
            <span className={styles.filterTitle}>
              Filters
              {hasActiveFilters && <span className={styles.filterCount}>({activeFiltersCount} applied)</span>}
            </span>
            <span className={styles.filterToggleHint}>
              {filtersOpen ? 'Hide' : 'Show'}
              {filtersOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </button>

          <div
            className={`${styles.filterControlsGrid} ${!filtersOpen ? styles.filterControlsGridCollapsed : ''}`}
          >
            {/* Search */}
            <div className={styles.field}>
              <Search size={14} className={styles.fieldIcon} />
              <input
                type="text"
                placeholder="Search name, phone, email"
                aria-label="Search leads"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={fieldClass(styles.input, false, `${styles.inputWithIcon} ${styles.inputWithClear}`)}
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} className={styles.clearInputBtn} aria-label="Clear search">
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Status */}
            <div className={styles.field}>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Status"
                className={fieldClass(styles.select, statusFilter !== 'all')}
              >
                <option value="all">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className={styles.selectChevron} />
            </div>

            {/* Course */}
            <div className={styles.field}>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                aria-label="Course"
                className={fieldClass(styles.select, courseFilter !== 'all')}
              >
                <option value="all">All courses</option>
                {allCourseOptions.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className={styles.selectChevron} />
            </div>

            {/* Year */}
            <div className={styles.field}>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Year"
                className={fieldClass(styles.select, yearFilter !== 'all')}
              >
                <option value="all">All years</option>
                {PRESET_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className={styles.selectChevron} />
            </div>

            {/* College */}
            <div className={styles.field}>
              <input
                list="college-options"
                type="text"
                placeholder="College"
                aria-label="College"
                value={collegeFilter}
                onChange={(e) => setCollegeFilter(e.target.value)}
                className={fieldClass(styles.input, collegeFilter.trim() !== '', styles.inputWithClear)}
              />
              <datalist id="college-options">
                {availableColleges.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {collegeFilter && (
                <button type="button" onClick={() => setCollegeFilter('')} className={styles.clearInputBtn} aria-label="Clear college">
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Date preset */}
            <div className={styles.field}>
              <select
                value={datePreset}
                onChange={(e) => handleDatePresetChange(e.target.value as any)}
                aria-label="Date added"
                className={fieldClass(styles.select, datePreset !== 'all')}
              >
                <option value="all">Added: any time</option>
                <option value="today">Added: today</option>
                <option value="yesterday">Added: yesterday</option>
                <option value="7days">Added: last 7 days</option>
                <option value="30days">Added: last 30 days</option>
                <option value="this_month">Added: this month</option>
                <option value="custom">Added: custom range</option>
              </select>
              <ChevronDown size={14} className={styles.selectChevron} />
            </div>
          </div>

          {/* Custom date range */}
          {(datePreset === 'custom' || startDate || endDate) && (
            <div className={styles.dateRangeRow}>
              <label>
                From
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDatePreset('custom');
                  }}
                  className={styles.dateInput}
                />
              </label>
              <label>
                To
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setDatePreset('custom');
                  }}
                  className={styles.dateInput}
                />
              </label>
              {(startDate || endDate) && (
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setDatePreset('all');
                  }}
                >
                  Clear dates
                </button>
              )}
            </div>
          )}

          {/* Applied filters */}
          {hasActiveFilters && (
            <div className={styles.activeChipsRow}>
              <span>Applied:</span>

              {isCallbacksDueToday && (
                <span className={styles.activeChip}>
                  <span>Callbacks due today ({callbacksCount})</span>
                  <button type="button" className={styles.activeChipRemove} onClick={() => setIsCallbacksDueToday(false)} aria-label="Remove callbacks filter">
                    <X size={12} />
                  </button>
                </span>
              )}

              {search.trim() && (
                <span className={styles.activeChip}>
                  <span>Search: &ldquo;{search}&rdquo;</span>
                  <button type="button" className={styles.activeChipRemove} onClick={() => setSearch('')} aria-label="Remove search filter">
                    <X size={12} />
                  </button>
                </span>
              )}

              {statusFilter !== 'all' && (
                <span className={styles.activeChip}>
                  <span>Status: {STATUS_LABELS[statusFilter] || statusFilter}</span>
                  <button type="button" className={styles.activeChipRemove} onClick={() => setStatusFilter('all')} aria-label="Remove status filter">
                    <X size={12} />
                  </button>
                </span>
              )}

              {courseFilter !== 'all' && (
                <span className={styles.activeChip}>
                  <span>Course: {courseFilter}</span>
                  <button type="button" className={styles.activeChipRemove} onClick={() => setCourseFilter('all')} aria-label="Remove course filter">
                    <X size={12} />
                  </button>
                </span>
              )}

              {yearFilter !== 'all' && (
                <span className={styles.activeChip}>
                  <span>Year: {yearFilter}</span>
                  <button type="button" className={styles.activeChipRemove} onClick={() => setYearFilter('all')} aria-label="Remove year filter">
                    <X size={12} />
                  </button>
                </span>
              )}

              {collegeFilter.trim() && (
                <span className={styles.activeChip}>
                  <span>College: {collegeFilter}</span>
                  <button type="button" className={styles.activeChipRemove} onClick={() => setCollegeFilter('')} aria-label="Remove college filter">
                    <X size={12} />
                  </button>
                </span>
              )}

              <button type="button" className={styles.linkBtn} onClick={handleResetFilters}>
                Clear all ({activeFiltersCount})
              </button>
            </div>
          )}
        </div>

        {/* Leads: loading / empty / cards / table */}
        {fetching ? (
          <div className={`${styles.statePanel} ${styles.statePanelCenter}`}>
            <BinaryLoadingCircle fullscreen={false} size={40} text="Loading..." />
          </div>
        ) : leads.length === 0 ? (
          <div className={styles.statePanel}>
            <h3 className={styles.emptyTitle}>No leads found</h3>
            <p className={styles.emptyText}>
              {hasActiveFilters
                ? 'No leads match these filters. Change or clear them to see more.'
                : 'There are no leads yet.'}
            </p>
            {hasActiveFilters && (
              <button type="button" onClick={handleResetFilters} className={styles.btnSecondary}>
                Clear filters
              </button>
            )}
          </div>
        ) : viewMode === 'cards' ? (
          /* Cards view (default on phones) */
          <div className={styles.mobileCardsList}>
            {leads.map((lead) => {
              const isSelected = selectedIds.includes(lead._id);

              return (
                <div
                  key={lead._id}
                  className={`${styles.leadCard} ${isSelected ? styles.leadCardSelected : ''}`}
                  onClick={() => setDrawerLeadId(lead._id)}
                >
                  <div className={styles.leadCardHeader}>
                    <div className={styles.leadCardHeaderLeft}>
                      <div className={styles.leadCardCheck} onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleToggleSelectRow(lead._id, e as any)}
                          className={styles.checkbox}
                          aria-label={`Select ${lead.name}`}
                        />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className={styles.nameLine}>
                          <span className={styles.leadCardStudentName}>{lead.name}</span>
                          <TemperatureBadge createdAt={lead.createdAt} />
                        </div>
                        <div className={styles.leadCardMeta}>
                          <span className={styles.sourceText}>{lead.source?.replace('_', ' ') || 'Website'}</span>
                          {lead.email && <span className={styles.ellipsis}>· {lead.email}</span>}
                        </div>
                      </div>
                    </div>

                    <span className={statusClass(lead.status)}>{STATUS_LABELS[lead.status] || lead.status}</span>
                  </div>

                  {/* Quick actions */}
                  <div className={styles.leadCardActionRow} onClick={(e) => e.stopPropagation()}>
                    <a href={`tel:${lead.phone}`} className={styles.btnPrimary}>
                      Call {lead.phone}
                    </a>
                    <button type="button" onClick={(e) => handleWhatsAppClick(lead, e)} className={styles.btnSecondary}>
                      WhatsApp
                    </button>
                    <button type="button" onClick={() => setDispositionLead(lead)} className={styles.btnSecondary}>
                      Log call
                    </button>
                  </div>

                  <dl className={styles.leadCardDetails}>
                    {lead.course && (
                      <>
                        <dt>Course</dt>
                        <dd>{lead.course}</dd>
                      </>
                    )}
                    {lead.collegeName && (
                      <>
                        <dt>College</dt>
                        <dd>
                          {lead.collegeName} {lead.year ? `(${lead.year})` : ''} {lead.branch ? `· ${lead.branch}` : ''}
                        </dd>
                      </>
                    )}
                    <dt>Added</dt>
                    <dd>{formatDate(lead.createdAt)}</dd>
                    {lead.followUpAt && (
                      <>
                        <dt>Callback</dt>
                        <dd className={styles.callbackText}>{formatDate(lead.followUpAt)}</dd>
                      </>
                    )}
                  </dl>

                  <div className={styles.leadCardFooter} onClick={(e) => e.stopPropagation()}>
                    <div className={styles.leadCardAssign}>
                      <ClaimOrReassignCell
                        leadId={lead._id}
                        assignedTo={lead.assignedTo}
                        assignedAgentName={lead.assignedAgentName}
                        currentUserId={crmUser.id}
                        isSuperAdmin={isSuperAdmin}
                        availableAgents={availableAgents}
                        onClaim={handleClaim}
                        onReassign={handleReassign}
                      />
                    </div>

                    <div className={styles.leadCardActionsMini}>
                      <button
                        type="button"
                        title="View activity"
                        aria-label="View activity"
                        onClick={() => setDrawerLeadId(lead._id)}
                        className={styles.iconActionBtn}
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        title="Send payment link"
                        aria-label="Send payment link"
                        onClick={() => setSendLinkLead(lead)}
                        className={styles.iconActionBtn}
                      >
                        <LinkIcon size={14} />
                      </button>
                      <button
                        type="button"
                        title="Edit lead"
                        aria-label="Edit lead"
                        onClick={(e) => handleOpenEditModal(lead, e)}
                        className={styles.iconActionBtn}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        title="Delete lead"
                        aria-label="Delete lead"
                        onClick={(e) => handleDeleteLead(lead._id, lead.name, e)}
                        className={styles.iconActionBtnDanger}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table view */
          <div className={styles.desktopTableWrapper}>
            <div className={styles.desktopTableMin} role="table" aria-label="Leads">
              <div className={`${styles.tableGrid} ${styles.tableHead}`} role="row">
                <div className={styles.checkCell} role="columnheader">
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && selectedIds.length === leads.length}
                    onChange={handleToggleSelectAll}
                    className={styles.checkbox}
                    aria-label="Select all leads"
                  />
                </div>
                <div role="columnheader">Student</div>
                <div role="columnheader">College and year</div>
                <div role="columnheader">Course</div>
                <div role="columnheader">Added / callback</div>
                <div role="columnheader">Status</div>
                <div role="columnheader">Counsellor</div>
                <div role="columnheader" className={styles.alignRight}>Actions</div>
              </div>

              {leads.map((lead) => {
                const updaterName =
                  lead.statusUpdatedByName ||
                  lead.callNotes?.[lead.callNotes.length - 1]?.agentName ||
                  (lead.source === 'public_form' ? 'Online Form' : '');

                const isSelected = selectedIds.includes(lead._id);

                return (
                  <div
                    key={lead._id}
                    role="row"
                    onClick={() => setDrawerLeadId(lead._id)}
                    className={`${styles.tableGrid} ${styles.tableRow} ${isSelected ? styles.tableRowSelected : ''}`}
                  >
                    <div className={styles.checkCell} role="cell" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleToggleSelectRow(lead._id, e as any)}
                        className={styles.checkbox}
                        aria-label={`Select ${lead.name}`}
                      />
                    </div>

                    {/* Student */}
                    <div role="cell" style={{ minWidth: 0 }}>
                      <div className={styles.nameLine}>
                        <span className={styles.leadName}>{lead.name}</span>
                        <TemperatureBadge createdAt={lead.createdAt} />
                      </div>
                      <a href={`tel:${lead.phone}`} onClick={(e) => e.stopPropagation()} className={styles.phoneLink}>
                        {lead.phone}
                      </a>
                      {lead.email && <div className={`${styles.mutedSmall} ${styles.ellipsis}`}>{lead.email}</div>}
                      <div className={styles.sourceText}>{lead.source?.replace('_', ' ') || 'Website'}</div>
                    </div>

                    {/* College and year */}
                    <div role="cell" style={{ minWidth: 0 }}>
                      <div className={`${styles.cellStrong} ${styles.ellipsis}`}>{lead.collegeName || '—'}</div>
                      {lead.year && <div className={styles.mutedSmall}>{lead.year}</div>}
                      {lead.branch && <div className={styles.mutedSmall}>Branch: {lead.branch}</div>}
                    </div>

                    {/* Course */}
                    <div role="cell" className={styles.cellStrong}>
                      {lead.course || '—'}
                    </div>

                    {/* Added / callback */}
                    <div role="cell">
                      <div className={styles.dateText}>{formatDate(lead.createdAt)}</div>
                      {lead.followUpAt && (
                        <div className={styles.callbackText} title={`Callback: ${formatDate(lead.followUpAt)}`}>
                          Callback: {formatDate(lead.followUpAt)}
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div role="cell" style={{ minWidth: 0 }}>
                      <span className={statusClass(lead.status)}>{STATUS_LABELS[lead.status] || lead.status}</span>
                      {updaterName && (
                        <div className={`${styles.mutedSmall} ${styles.ellipsis}`} title={`Status updated by ${updaterName}`} style={{ marginTop: 3 }}>
                          by {updaterName}
                        </div>
                      )}
                    </div>

                    {/* Counsellor */}
                    <div role="cell" onClick={(e) => e.stopPropagation()}>
                      <ClaimOrReassignCell
                        leadId={lead._id}
                        assignedTo={lead.assignedTo}
                        assignedAgentName={lead.assignedAgentName}
                        currentUserId={crmUser.id}
                        isSuperAdmin={isSuperAdmin}
                        availableAgents={availableAgents}
                        onClaim={handleClaim}
                        onReassign={handleReassign}
                      />
                    </div>

                    {/* Actions */}
                    <div role="cell" className={styles.rowActions} onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        title="Log call outcome"
                        aria-label="Log call outcome"
                        onClick={() => setDispositionLead(lead)}
                        className={styles.iconActionBtn}
                      >
                        <Phone size={14} />
                      </button>
                      <button
                        type="button"
                        title="Open WhatsApp chat"
                        aria-label="Open WhatsApp chat"
                        onClick={(e) => handleWhatsAppClick(lead, e)}
                        className={styles.iconActionBtn}
                      >
                        <MessageCircle size={14} />
                      </button>
                      <button
                        type="button"
                        title="Send payment link"
                        aria-label="Send payment link"
                        onClick={() => setSendLinkLead(lead)}
                        className={styles.iconActionBtn}
                      >
                        <LinkIcon size={14} />
                      </button>
                      <button
                        type="button"
                        title="Edit lead"
                        aria-label="Edit lead"
                        onClick={(e) => handleOpenEditModal(lead, e)}
                        className={styles.iconActionBtn}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        title="Delete lead"
                        aria-label="Delete lead"
                        onClick={(e) => handleDeleteLead(lead._id, lead.name, e)}
                        className={styles.iconActionBtnDanger}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Bulk Action Bar (Fixed at bottom on multi-selection) */}
      <BulkActionBar
        selectedCount={selectedIds.length}
        availableAgents={availableAgents}
        onDeselectAll={() => setSelectedIds([])}
        onBulkAssign={handleBulkAssign}
        onBulkStatus={handleBulkStatus}
        onBulkDelete={handleBulkDelete}
      />

      {/* Activity Timeline Slide-over Drawer */}
      {drawerLeadId && (
        <LeadActivityDrawer
          leadId={drawerLeadId}
          onClose={() => setDrawerLeadId(null)}
          onOpenDisposition={(l) => {
            setDrawerLeadId(null);
            setDispositionLead(l);
          }}
          onOpenSendLink={(l) => {
            setDrawerLeadId(null);
            setSendLinkLead(l);
          }}
        />
      )}

      {/* Standard Disposition Modal */}
      {dispositionLead && (
        <DispositionModal
          lead={dispositionLead}
          onClose={() => setDispositionLead(null)}
          onSave={handleSaveDisposition}
        />
      )}

      {/* Follow-Up Scheduled Callback Modal */}
      {followUpModalLead && (
        <FollowUpSchedulerModal
          lead={followUpModalLead}
          onClose={() => setFollowUpModalLead(null)}
          onSave={handleSaveScheduledFollowUp}
        />
      )}

      {/* Send Link Modal */}
      {sendLinkLead && (
        <SendLinkModal
          lead={sendLinkLead}
          onClose={() => setSendLinkLead(null)}
        />
      )}

      {/* Lead Create / Edit Modal */}
      <LeadFormModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setEditingLead(null);
        }}
        onSave={handleSaveLead}
        lead={editingLead}
        availableAgents={availableAgents}
        isSuperAdmin={isSuperAdmin}
      />
    </div>
  );
}
