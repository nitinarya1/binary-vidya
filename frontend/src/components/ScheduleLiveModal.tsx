'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Radio,
  Calendar,
  Clock,
  Upload,
  Image as ImageIcon,
  BookOpen,
  GraduationCap,
  Sparkles,
  Loader2,
  Trash2,
  ExternalLink,
  Plus,
  Edit2,
  Video,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Square,
  Layers,
} from 'lucide-react';
import { compressThumbnail } from '../lib/imageCompressor';

export interface ProgramOption {
  id: string;
  title: string;
  slug?: string;
  chapters?: Array<{ title: string; lessons?: any[] }>;
}

export interface LiveSessionRecord {
  _id?: string;
  id?: string;
  meetingId: string;
  title: string;
  courseTitle: string;
  courseId: string;
  targetType?: 'course' | 'internship';
  section?: string;
  thumbnail?: string;
  instructorName?: string;
  instructorEmail?: string;
  description?: string;
  scheduledAt?: string;
  status: 'scheduled' | 'live' | 'ended';
  startedAt?: string;
  endedAt?: string;
  attendeesCount?: number;
}

export interface ScheduleLiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (session: any) => void;
  courses: ProgramOption[];
  trainingPrograms: ProgramOption[];
  instructorName: string;
  instructorEmail: string;
}

export function ScheduleLiveModal({
  isOpen,
  onClose,
  onSaved,
  courses,
  trainingPrograms,
  instructorName,
  instructorEmail,
}: ScheduleLiveModalProps) {
  // Modal View: 'list' (All scheduled/active sessions) or 'form' (create / edit)
  const [modalView, setModalView] = useState<'list' | 'form'>('list');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  // List of all live sessions
  const [sessions, setSessions] = useState<LiveSessionRecord[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionFilter, setSessionFilter] = useState<'all' | 'live' | 'scheduled' | 'ended'>('all');

  // Form Fields
  const [targetType, setTargetType] = useState<'course' | 'internship'>('internship');
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [section, setSection] = useState('training');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [statusVal, setStatusVal] = useState<'scheduled' | 'live'>('scheduled');

  const [submitting, setSubmitting] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fetch all sessions from database
  const fetchLiveSessions = async () => {
    try {
      setLoadingSessions(true);
      const res = await fetch('/api/live/sessions');
      const data = await res.json();
      if (data.success && Array.isArray(data.sessions)) {
        setSessions(data.sessions);
      }
    } catch (err) {
      console.error('Failed to fetch live sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  // Reset form to default create state
  const resetForm = () => {
    setEditingSessionId(null);
    setTargetType('internship');
    setSection('training');
    setTitle('');
    setDescription('');
    setThumbnail('');
    setStatusVal('scheduled');

    const d = new Date();
    d.setHours(d.getHours() + 2);
    d.setMinutes(0, 0, 0);
    const isoLocal = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setScheduledAt(isoLocal);

    if (trainingPrograms.length > 0) {
      setSelectedProgramId(trainingPrograms[0].id);
      setTitle(`${trainingPrograms[0].title} — Live Masterclass`);
    } else if (courses.length > 0) {
      setSelectedProgramId(courses[0].id);
      setTitle(`${courses[0].title} — Live Masterclass`);
    } else {
      setSelectedProgramId('');
    }
  };

  // Initialize on open
  useEffect(() => {
    if (isOpen) {
      fetchLiveSessions();
      resetForm();
      setActionNotice(null);
    }
  }, [isOpen]);

  // When switching to create mode, reset
  const handleOpenCreateForm = () => {
    resetForm();
    setModalView('form');
  };

  // When clicking Edit on a session
  const handleStartEdit = (session: LiveSessionRecord) => {
    setEditingSessionId(session.meetingId || session._id || null);
    setTitle(session.title || '');
    setDescription(session.description || '');
    setThumbnail(session.thumbnail || '');
    setTargetType(session.targetType === 'course' ? 'course' : 'internship');
    setSelectedProgramId(session.courseId || '');
    setSection(session.section || (session.targetType === 'course' ? 'General' : 'training'));

    if (session.scheduledAt) {
      const d = new Date(session.scheduledAt);
      const isoLocal = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      setScheduledAt(isoLocal);
    }
    setStatusVal(session.status === 'live' ? 'live' : 'scheduled');
    setModalView('form');
  };

  // When changing target program
  const handleProgramChange = (progId: string) => {
    setSelectedProgramId(progId);
    const list = targetType === 'internship' ? trainingPrograms : courses;
    const found = list.find((p) => p.id === progId);
    if (found) {
      setTitle(`${found.title} — Live Masterclass`);
      if (targetType === 'course') {
        const chapters = found.chapters || [];
        if (chapters.length > 0) {
          setSection(chapters[0].title);
        } else {
          setSection('Section 1 - Fundamentals');
        }
      }
    }
  };

  const handleTargetTypeChange = (type: 'course' | 'internship') => {
    setTargetType(type);
    const list = type === 'internship' ? trainingPrograms : courses;
    if (list.length > 0) {
      setSelectedProgramId(list[0].id);
      setTitle(`${list[0].title} — Live Masterclass`);
      if (type === 'internship') {
        setSection('training');
      } else {
        const chs = list[0].chapters || [];
        setSection(chs[0]?.title || 'Section 1 - Fundamentals');
      }
    } else {
      setSelectedProgramId('');
      setSection(type === 'internship' ? 'training' : 'General');
    }
  };

  // Compress thumbnail
  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setCompressing(true);
      const res = await compressThumbnail(file, { maxWidth: 1280, maxHeight: 720, quality: 0.85 });
      setThumbnail(res.dataUrl);
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message || 'Failed to compress thumbnail' });
    } finally {
      setCompressing(false);
    }
  };

  // Submit Handler: Create or Edit
  const handleSubmitForm = async (mode: 'scheduled' | 'live') => {
    setActionNotice(null);
    const list = targetType === 'internship' ? trainingPrograms : courses;
    const selectedProgram = list.find((p) => p.id === selectedProgramId);

    if (!selectedProgram) {
      setActionNotice({ type: 'error', message: 'Please select a valid Course or Internship program.' });
      return;
    }

    if (!title.trim()) {
      setActionNotice({ type: 'error', message: 'Please enter a live class title.' });
      return;
    }

    try {
      setSubmitting(true);

      if (editingSessionId) {
        // UPDATE existing session via PUT
        const res = await fetch('/api/live/sessions', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            meetingId: editingSessionId,
            title: title.trim(),
            courseTitle: selectedProgram.title,
            courseId: selectedProgram.id,
            targetType,
            section: section || 'training',
            thumbnail,
            instructorName: instructorName || 'Binary Vidya Lead Faculty',
            description: description.trim(),
            scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : new Date().toISOString(),
            status: mode,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setActionNotice({ type: 'success', message: 'Live session updated successfully!' });
          fetchLiveSessions();
          setModalView('list');
          onSaved(data.session);
        } else {
          setActionNotice({ type: 'error', message: data.message || 'Failed to update session' });
        }
      } else {
        // CREATE new session via POST
        const res = await fetch('/api/live/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            courseTitle: selectedProgram.title,
            courseId: selectedProgram.id,
            targetType,
            section: section || 'training',
            thumbnail,
            instructorName: instructorName || 'Binary Vidya Lead Faculty',
            instructorEmail,
            description: description.trim(),
            scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : new Date().toISOString(),
            status: mode,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setActionNotice({
            type: 'success',
            message: mode === 'live' ? 'Live session broadcast started!' : 'Class scheduled successfully!',
          });
          fetchLiveSessions();
          setModalView('list');
          onSaved(data.session);
        } else {
          setActionNotice({ type: 'error', message: data.message || 'Failed to create session' });
        }
      }
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message || 'Network error occurred' });
    } finally {
      setSubmitting(false);
    }
  };

  // Quick State Transition: Start Live Now
  const handleQuickGoLive = async (session: LiveSessionRecord) => {
    try {
      const res = await fetch('/api/live/sessions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meetingId: session.meetingId,
          status: 'live',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionNotice({ type: 'success', message: `"${session.title}" is now LIVE!` });
        fetchLiveSessions();
      } else {
        setActionNotice({ type: 'error', message: data.message || 'Failed to launch live broadcast' });
      }
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
    }
  };

  // Quick State Transition: End Live Session
  const handleQuickEndLive = async (session: LiveSessionRecord) => {
    if (!confirm(`Are you sure you want to end live broadcast for "${session.title}"?`)) return;
    try {
      const res = await fetch('/api/live/sessions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meetingId: session.meetingId,
          status: 'ended',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionNotice({ type: 'success', message: `Class broadcast ended.` });
        fetchLiveSessions();
      } else {
        setActionNotice({ type: 'error', message: data.message || 'Failed to end session' });
      }
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
    }
  };

  // Delete / Cancel Live Session
  const handleDeleteSession = async (session: LiveSessionRecord) => {
    if (!confirm(`Are you sure you want to permanently delete live class "${session.title}"?`)) return;
    try {
      const res = await fetch(`/api/live/sessions?id=${session.meetingId || session._id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setActionNotice({ type: 'success', message: 'Session deleted successfully.' });
        fetchLiveSessions();
      } else {
        setActionNotice({ type: 'error', message: data.message || 'Failed to delete session' });
      }
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
    }
  };

  if (!isOpen) return null;

  // Filtered Sessions List
  const filteredSessions = sessions.filter((s) => {
    if (sessionFilter === 'all') return true;
    return s.status === sessionFilter;
  });

  const activeLiveCount = sessions.filter((s) => s.status === 'live').length;

  const formatSectionLabel = (sec?: string) => {
    if (!sec || sec === 'training') return 'Training';
    if (sec === 'minor') return 'Minor Project';
    if (sec === 'major') return 'Major Project';
    return sec;
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(28, 25, 23, 0.75)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '820px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.3)',
          overflow: 'hidden',
          animation: 'fadeInModal 0.2s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #e7e5e4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #fafaf9 0%, #ffffff 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.35)',
              }}
            >
              <Radio size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#1c1917' }}>
                Live Masterclass &amp; WebRTC Studio
              </h3>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#78716c' }}>
                Schedule classes, select curriculum section (Training / Minor / Major), or manage broadcasts.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: '#f5f5f4',
              border: 'none',
              color: '#78716c',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher & Stats Bar */}
        <div
          style={{
            padding: '12px 24px',
            background: '#ffffff',
            borderBottom: '1px solid #f5f5f4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setModalView('list');
                setActionNotice(null);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '9px',
                fontSize: '13px',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                background: modalView === 'list' ? '#292524' : '#f5f5f4',
                color: modalView === 'list' ? '#ffffff' : '#57534e',
                transition: 'all 0.15s ease',
              }}
            >
              <Calendar size={14} />
              <span>Scheduled &amp; Live Classes ({sessions.length})</span>
              {activeLiveCount > 0 && (
                <span
                  style={{
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: '9999px',
                    marginLeft: '2px',
                  }}
                >
                  {activeLiveCount} LIVE
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenCreateForm}
              style={{
                padding: '8px 16px',
                borderRadius: '9px',
                fontSize: '13px',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                background: modalView === 'form' && !editingSessionId ? '#ea580c' : '#f5f5f4',
                color: modalView === 'form' && !editingSessionId ? '#ffffff' : '#57534e',
                transition: 'all 0.15s ease',
              }}
            >
              <Plus size={14} />
              <span>+ Schedule / Launch Class</span>
            </button>
          </div>

          {/* Quick Refresh */}
          {modalView === 'list' && (
            <button
              type="button"
              onClick={fetchLiveSessions}
              disabled={loadingSessions}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #e7e5e4',
                background: '#ffffff',
                color: '#78716c',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
              title="Refresh session status"
            >
              <RefreshCw size={13} className={loadingSessions ? 'animate-spin' : ''} />
              <span>Sync</span>
            </button>
          )}
        </div>

        {/* Global Notice Banner */}
        {actionNotice && (
          <div
            style={{
              padding: '10px 24px',
              background: actionNotice.type === 'success' ? '#f0fdf4' : '#fef2f2',
              borderBottom: `1px solid ${actionNotice.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '13px',
              fontWeight: 600,
              color: actionNotice.type === 'success' ? '#15803d' : '#b91c1c',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {actionNotice.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <span>{actionNotice.message}</span>
            </div>
            <button
              onClick={() => setActionNotice(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '16px' }}
            >
              ×
            </button>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          {/* TAB 1: ALL SESSIONS LIST (CRUD READ / UPDATE / DELETE) */}
          {modalView === 'list' && (
            <div>
              {/* Filter Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#78716c' }}>Filter:</span>
                {(['all', 'live', 'scheduled', 'ended'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setSessionFilter(f)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: sessionFilter === f ? '#e7e5e4' : '#fafaf9',
                      color: sessionFilter === f ? '#1c1917' : '#78716c',
                      textTransform: 'capitalize',
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Sessions Grid / List */}
              {loadingSessions ? (
                <div style={{ textAlign: 'center', padding: '48px 0', color: '#78716c' }}>
                  <Loader2 size={28} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block' }} />
                  <span>Loading scheduled and active sessions...</span>
                </div>
              ) : filteredSessions.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '48px 20px',
                    background: '#fafaf9',
                    borderRadius: '14px',
                    border: '1.5px dashed #d6d3d1',
                  }}
                >
                  <Radio size={36} color="#a8a29e" style={{ margin: '0 auto 12px' }} />
                  <h4 style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 800, color: '#292524' }}>
                    No Live Sessions Found
                  </h4>
                  <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#78716c', maxWidth: '380px', marginInline: 'auto' }}>
                    There are no live classes matching this filter.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenCreateForm}
                    style={{
                      padding: '9px 18px',
                      borderRadius: '9px',
                      background: '#ea580c',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Plus size={15} /> Schedule New Live Class
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {filteredSessions.map((session) => {
                    const isLive = session.status === 'live';
                    const isScheduled = session.status === 'scheduled';

                    return (
                      <div
                        key={session.meetingId || session._id}
                        style={{
                          background: isLive ? '#fffaf0' : '#ffffff',
                          border: isLive ? '1.5px solid #f97316' : '1px solid #e7e5e4',
                          borderRadius: '14px',
                          padding: '16px 18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '14px',
                          boxShadow: isLive ? '0 4px 14px rgba(249, 115, 22, 0.12)' : '0 2px 6px rgba(0,0,0,0.02)',
                        }}
                      >
                        {/* Left: Thumbnail & Info */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 340px' }}>
                          {session.thumbnail ? (
                            <img
                              src={session.thumbnail}
                              alt={session.title}
                              style={{
                                width: '80px',
                                height: '52px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '80px',
                                height: '52px',
                                borderRadius: '8px',
                                background: isLive
                                  ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                                  : 'linear-gradient(135deg, #292524 0%, #44403c 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#ffffff',
                                flexShrink: 0,
                              }}
                            >
                              <Radio size={22} />
                            </div>
                          )}

                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                              {isLive ? (
                                <span
                                  style={{
                                    background: '#ef4444',
                                    color: '#ffffff',
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    padding: '2px 7px',
                                    borderRadius: '5px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    letterSpacing: '0.5px',
                                  }}
                                >
                                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff' }} />
                                  LIVE NOW
                                </span>
                              ) : isScheduled ? (
                                <span
                                  style={{
                                    background: '#fafaf9',
                                    color: '#ea580c',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: '5px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <Clock size={11} /> SCHEDULED
                                </span>
                              ) : (
                                <span
                                  style={{
                                    background: '#f5f5f4',
                                    color: '#78716c',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: '5px',
                                  }}
                                >
                                  ENDED
                                </span>
                              )}

                              {/* Section Badge */}
                              <span
                                style={{
                                  background: '#fafaf9',
                                  border: '1px solid #d6d3d1',
                                  color: '#1c1917',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '5px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                <Layers size={10} color="#ea580c" />
                                {formatSectionLabel(session.section)}
                              </span>

                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  color: session.targetType === 'internship' ? '#059669' : '#ea580c',
                                }}
                              >
                                {session.courseTitle}
                              </span>
                            </div>

                            <h4 style={{ margin: '0 0 4px', fontSize: '14.5px', fontWeight: 800, color: '#1c1917' }}>
                              {session.title}
                            </h4>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: '#78716c' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <Calendar size={12} />
                                {session.scheduledAt
                                  ? new Date(session.scheduledAt).toLocaleString('en-US', {
                                      weekday: 'short',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : 'Not set'}
                              </span>
                              <span>•</span>
                              <span>Faculty: {session.instructorName || 'Lead Faculty'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right: CRUD Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {/* Enter Studio Link */}
                          <Link
                            href={`/live/${session.meetingId}`}
                            target="_blank"
                            style={{
                              padding: '8px 14px',
                              borderRadius: '8px',
                              background: isLive ? '#ef4444' : '#ea580c',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: 700,
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: isLive ? '0 2px 8px rgba(239, 68, 68, 0.3)' : 'none',
                            }}
                            title="Enter Live WebRTC Classroom"
                          >
                            <Video size={13} />
                            <span>{isLive ? 'Enter Studio' : 'Preview Studio'}</span>
                            <ExternalLink size={12} />
                          </Link>

                          {/* Quick Go Live toggle */}
                          {isScheduled && (
                            <button
                              type="button"
                              onClick={() => handleQuickGoLive(session)}
                              style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                color: '#dc2626',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                              title="Start Broadcasting Immediately"
                            >
                              <Radio size={12} />
                              <span>Go Live</span>
                            </button>
                          )}

                          {/* Quick End Live toggle */}
                          {isLive && (
                            <button
                              type="button"
                              onClick={() => handleQuickEndLive(session)}
                              style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                background: '#fafaf9',
                                border: '1px solid #e7e5e4',
                                color: '#57534e',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                              title="End broadcast"
                            >
                              <Square size={12} />
                              <span>End</span>
                            </button>
                          )}

                          {/* Edit Session */}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(session)}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: '#f5f5f4',
                              border: '1px solid #e7e5e4',
                              color: '#44403c',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                            title="Edit class details and schedule"
                          >
                            <Edit2 size={12} />
                            <span>Edit</span>
                          </button>

                          {/* Delete Session */}
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(session)}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: '#fff1f2',
                              border: '1px solid #ffe4e6',
                              color: '#e11d48',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                            title="Cancel / Delete scheduled class"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CREATE / EDIT FORM */}
          {modalView === 'form' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#1c1917' }}>
                  {editingSessionId ? 'Edit Scheduled Live Class' : 'Configure New Live Masterclass'}
                </h4>
                <button
                  type="button"
                  onClick={() => setModalView('list')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ea580c',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ← Back to Scheduled Classes
                </button>
              </div>

              {/* Target Type Selector: Courses vs Internships */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '8px' }}>
                  Select Target Program Category
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => handleTargetTypeChange('internship')}
                    style={{
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: targetType === 'internship' ? '2px solid #059669' : '1px solid #d6d3d1',
                      background: targetType === 'internship' ? '#ecfdf5' : '#ffffff',
                      color: targetType === 'internship' ? '#065f46' : '#78716c',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <GraduationCap size={16} />
                    <span>Training &amp; Internships ({trainingPrograms.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTargetTypeChange('course')}
                    style={{
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: targetType === 'course' ? '2px solid #ea580c' : '1px solid #d6d3d1',
                      background: targetType === 'course' ? '#fafaf9' : '#ffffff',
                      color: targetType === 'course' ? '#9a3412' : '#78716c',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <BookOpen size={16} />
                    <span>Technical Courses ({courses.length})</span>
                  </button>
                </div>
              </div>

              {/* Select Specific Course or Program */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '6px' }}>
                  Assign to Program / Batch <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={selectedProgramId}
                  onChange={(e) => handleProgramChange(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #d6d3d1',
                    fontSize: '13.5px',
                    color: '#1c1917',
                    background: '#ffffff',
                    outline: 'none',
                  }}
                >
                  {(targetType === 'internship' ? trainingPrograms : courses).map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {prog.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Section (Training, Minor Project, Major Project, or Course Chapter) */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '6px' }}>
                  Curriculum Section <span style={{ color: '#ef4444' }}>*</span>
                </label>
                {targetType === 'internship' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {[
                      { key: 'training', label: '1. Training' },
                      { key: 'minor', label: '2. Minor Project' },
                      { key: 'major', label: '3. Major Project' },
                    ].map((sec) => (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => setSection(sec.key)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: section === sec.key ? '2px solid #059669' : '1px solid #d6d3d1',
                          background: section === sec.key ? '#ecfdf5' : '#ffffff',
                          color: section === sec.key ? '#065f46' : '#78716c',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div>
                    {(() => {
                      const selectedCourse = courses.find((c) => c.id === selectedProgramId);
                      const chapters = selectedCourse?.chapters || [];

                      if (chapters.length > 0) {
                        return (
                          <select
                            value={section}
                            onChange={(e) => setSection(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px 14px',
                              borderRadius: '10px',
                              border: '1px solid #d6d3d1',
                              fontSize: '13.5px',
                              color: '#1c1917',
                              background: '#ffffff',
                              outline: 'none',
                            }}
                          >
                            {chapters.map((ch, idx) => (
                              <option key={ch.title || idx} value={ch.title || `Chapter ${idx + 1}`}>
                                Chapter {idx + 1}: {ch.title}
                              </option>
                            ))}
                            <option value="General Live Session">General Live Masterclass</option>
                          </select>
                        );
                      }

                      return (
                        <input
                          type="text"
                          value={section}
                          onChange={(e) => setSection(e.target.value)}
                          placeholder="e.g. Chapter 1: Core Fundamentals"
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: '1px solid #d6d3d1',
                            fontSize: '13.5px',
                            color: '#1c1917',
                            outline: 'none',
                          }}
                        />
                      );
                    })()}
                  </div>
                )}
                <span style={{ fontSize: '11.5px', color: '#78716c', marginTop: '4px', display: 'block' }}>
                  Students will see this live session under their {targetType === 'internship' ? 'selected track (Training / Minor / Major)' : 'chapter section'}.
                </span>
              </div>

              {/* Session Title */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '6px' }}>
                  Live Session Title <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Masterclass: Full-Stack React 19 & Next.js Architecture"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #d6d3d1',
                    fontSize: '13.5px',
                    color: '#1c1917',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Scheduled Date & Time */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '6px' }}>
                  Scheduled Date &amp; Time
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #d6d3d1',
                      fontSize: '13.5px',
                      color: '#1c1917',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const isoLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                      setScheduledAt(isoLocal);
                    }}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #d6d3d1',
                      background: '#fafaf9',
                      color: '#57534e',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Set to Now
                  </button>
                </div>
              </div>

              {/* Custom Thumbnail Upload */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '6px' }}>
                  Live Class Banner / Thumbnail
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {thumbnail ? (
                    <div style={{ position: 'relative', width: '130px', height: '74px', borderRadius: '10px', overflow: 'hidden' }}>
                      <img src={thumbnail} alt="Thumbnail preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => setThumbnail('')}
                        style={{
                          position: 'absolute',
                          top: 4,
                          right: 4,
                          background: 'rgba(0,0,0,0.6)',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '50%',
                          width: '22px',
                          height: '22px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        title="Remove"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        width: '130px',
                        height: '74px',
                        borderRadius: '10px',
                        border: '1.5px dashed #d6d3d1',
                        background: '#fafaf9',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        color: '#78716c',
                        cursor: 'pointer',
                      }}
                    >
                      <Upload size={18} />
                      <span style={{ fontSize: '11px', fontWeight: 700 }}>Upload Image</span>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailUpload}
                    style={{ display: 'none' }}
                  />

                  <div style={{ flex: 1 }}>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={compressing}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: '1px solid #d6d3d1',
                        background: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        color: '#292524',
                      }}
                    >
                      {compressing ? 'Compressing...' : 'Browse Image'}
                    </button>
                    <span style={{ fontSize: '11.5px', color: '#78716c', display: 'block', marginTop: '4px' }}>
                      Recommended: 1280x720 (16:9). Auto-compressed.
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#57534e', marginBottom: '6px' }}>
                  Session Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes, instructions or topics..."
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #d6d3d1',
                    fontSize: '13.5px',
                    color: '#1c1917',
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Form Action Buttons */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '16px',
                  borderTop: '1px solid #f5f5f4',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalView('list')}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '10px',
                    border: '1px solid #d6d3d1',
                    background: '#ffffff',
                    color: '#57534e',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    disabled={submitting || compressing}
                    onClick={() => handleSubmitForm('scheduled')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 18px',
                      borderRadius: '10px',
                      border: '1px solid #d6d3d1',
                      background: '#ffffff',
                      color: '#292524',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Calendar size={15} color="#ea580c" />
                    <span>{editingSessionId ? 'Save as Scheduled' : 'Schedule for Later'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting || compressing}
                    onClick={() => handleSubmitForm('live')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 20px',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.35)',
                    }}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Radio size={16} />
                        <span>{editingSessionId ? 'Update & Broadcast Live' : 'Go Live Now'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}