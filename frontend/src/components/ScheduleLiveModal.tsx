'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { X, Loader2, RefreshCw, ExternalLink } from 'lucide-react';
import { compressThumbnail } from '../lib/imageCompressor';
import styles from './AdminModal.module.css';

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
      setTitle(`${trainingPrograms[0].title}: live class`);
    } else if (courses.length > 0) {
      setSelectedProgramId(courses[0].id);
      setTitle(`${courses[0].title}: live class`);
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
      setTitle(`${found.title}: live class`);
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
      setTitle(`${list[0].title}: live class`);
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
          setActionNotice({ type: 'success', message: 'Live class updated.' });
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
            message: mode === 'live' ? 'Class created and started.' : 'Class scheduled.',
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
        setActionNotice({ type: 'success', message: `"${session.title}" is now live.` });
        fetchLiveSessions();
      } else {
        setActionNotice({ type: 'error', message: data.message || 'Failed to start class' });
      }
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
    }
  };

  // Quick State Transition: End Live Session
  const handleQuickEndLive = async (session: LiveSessionRecord) => {
    if (!confirm(`End the live class "${session.title}"?`)) return;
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
        setActionNotice({ type: 'success', message: 'Class ended.' });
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
    if (!confirm(`Permanently delete the live class "${session.title}"?`)) return;
    try {
      const res = await fetch(`/api/live/sessions?id=${session.meetingId || session._id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setActionNotice({ type: 'success', message: 'Class deleted.' });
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

  const statusLabel = (status: LiveSessionRecord['status']) => {
    if (status === 'live') return 'Live now';
    if (status === 'scheduled') return 'Scheduled';
    return 'Ended';
  };

  const statusClass = (status: LiveSessionRecord['status']) => {
    if (status === 'live') return styles.statusLive;
    if (status === 'scheduled') return styles.statusScheduled;
    return styles.statusEnded;
  };

  const selectedCourse = courses.find((c) => c.id === selectedProgramId);
  const courseChapters = selectedCourse?.chapters || [];

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={`${styles.panel} ${styles.panelWide}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="live-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id="live-modal-title" className={styles.title}>
              Live classes
            </h2>
            <p className={styles.subtitle}>Schedule, start, edit or end live classes for a course or training program.</p>
          </div>
          <button type="button" onClick={onClose} className={styles.closeBtn} aria-label="Close" title="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            <button
              type="button"
              onClick={() => {
                setModalView('list');
                setActionNotice(null);
              }}
              className={`${styles.tab} ${modalView === 'list' ? styles.tabActive : ''}`}
            >
              All classes ({sessions.length})
              {activeLiveCount > 0 && <span className={styles.liveCount}>{activeLiveCount} live</span>}
            </button>
            <button
              type="button"
              onClick={handleOpenCreateForm}
              className={`${styles.tab} ${modalView === 'form' && !editingSessionId ? styles.tabActive : ''}`}
            >
              New class
            </button>
          </div>

          {modalView === 'list' && (
            <button
              type="button"
              onClick={fetchLiveSessions}
              disabled={loadingSessions}
              className={styles.linkBtn}
              title="Reload sessions"
            >
              <RefreshCw size={13} className={loadingSessions ? styles.spin : ''} />
              Refresh
            </button>
          )}
        </div>

        {actionNotice && (
          <div
            className={`${styles.notice} ${actionNotice.type === 'success' ? styles.noticeSuccess : styles.noticeError}`}
            role={actionNotice.type === 'error' ? 'alert' : 'status'}
          >
            <span>{actionNotice.message}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className={styles.noticeDismiss}
              aria-label="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className={styles.body}>
          {modalView === 'list' && (
            <div>
              <div className={styles.filterRow}>
                <span className={styles.filterLabel}>Show</span>
                {(['all', 'live', 'scheduled', 'ended'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={sessionFilter === f}
                    onClick={() => setSessionFilter(f)}
                    className={`${styles.filterBtn} ${sessionFilter === f ? styles.filterBtnActive : ''}`}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>

              {loadingSessions ? (
                <div className={styles.loading}>
                  <Loader2 size={18} className={styles.spin} />
                  <span>Loading classes...</span>
                </div>
              ) : filteredSessions.length === 0 ? (
                <div className={styles.empty}>
                  <p>No live classes match this filter.</p>
                  <button type="button" onClick={handleOpenCreateForm} className={styles.primaryBtn}>
                    Schedule a class
                  </button>
                </div>
              ) : (
                <ul className={styles.sessionList}>
                  {filteredSessions.map((session) => {
                    const isLive = session.status === 'live';
                    const isScheduled = session.status === 'scheduled';

                    return (
                      <li key={session.meetingId || session._id} className={styles.sessionRow}>
                        <div className={styles.sessionMain}>
                          {session.thumbnail && (
                            <img src={session.thumbnail} alt="" className={styles.sessionThumb} />
                          )}
                          <div>
                            <h3 className={styles.sessionTitle}>{session.title}</h3>
                            <p className={styles.sessionMeta}>
                              <span className={`${styles.status} ${statusClass(session.status)}`}>
                                {isLive && <span className={styles.liveDot} aria-hidden="true" />}
                                {statusLabel(session.status)}
                              </span>
                              {' · '}
                              {session.scheduledAt
                                ? new Date(session.scheduledAt).toLocaleString('en-US', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Time not set'}
                            </p>
                            <p className={styles.sessionMeta}>
                              {session.courseTitle} · {formatSectionLabel(session.section)} ·{' '}
                              {session.instructorName || 'Lead Faculty'}
                            </p>
                          </div>
                        </div>

                        <div className={styles.sessionActions}>
                          {isScheduled && (
                            <button
                              type="button"
                              onClick={() => handleQuickGoLive(session)}
                              className={`${styles.primaryBtn} ${styles.small}`}
                              title="Mark this class as live now"
                            >
                              Start
                            </button>
                          )}
                          {isLive && (
                            <button
                              type="button"
                              onClick={() => handleQuickEndLive(session)}
                              className={`${styles.secondaryBtn} ${styles.small}`}
                              title="End this live class"
                            >
                              End
                            </button>
                          )}
                          <Link
                            href={`/live/${session.meetingId}`}
                            target="_blank"
                            className={`${styles.secondaryBtn} ${styles.small}`}
                            title="Open the classroom in a new tab"
                          >
                            {isLive ? 'Open room' : 'Preview room'}
                            <ExternalLink size={12} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(session)}
                            className={`${styles.secondaryBtn} ${styles.small}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(session)}
                            className={`${styles.dangerBtn} ${styles.small}`}
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {modalView === 'form' && (
            <div className={styles.form}>
              <div className={styles.formHead}>
                <h3 className={styles.formTitle}>{editingSessionId ? 'Edit live class' : 'New live class'}</h3>
                <button type="button" onClick={() => setModalView('list')} className={styles.linkBtn}>
                  Back to all classes
                </button>
              </div>

              <div className={styles.field}>
                <span className={styles.label} id="live-target-label">
                  Program type
                </span>
                <div className={styles.segmented} role="group" aria-labelledby="live-target-label">
                  <button
                    type="button"
                    aria-pressed={targetType === 'internship'}
                    onClick={() => handleTargetTypeChange('internship')}
                    className={`${styles.segment} ${targetType === 'internship' ? styles.segmentActive : ''}`}
                  >
                    Training and internship ({trainingPrograms.length})
                  </button>
                  <button
                    type="button"
                    aria-pressed={targetType === 'course'}
                    onClick={() => handleTargetTypeChange('course')}
                    className={`${styles.segment} ${targetType === 'course' ? styles.segmentActive : ''}`}
                  >
                    Course ({courses.length})
                  </button>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="live-program" className={styles.label}>
                  Program
                </label>
                <select
                  id="live-program"
                  value={selectedProgramId}
                  onChange={(e) => handleProgramChange(e.target.value)}
                  className={styles.input}
                >
                  {(targetType === 'internship' ? trainingPrograms : courses).map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {prog.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <span className={styles.label} id="live-section-label">
                  Section
                </span>
                {targetType === 'internship' ? (
                  <div className={styles.segmented} role="group" aria-labelledby="live-section-label">
                    {[
                      { key: 'training', label: 'Training' },
                      { key: 'minor', label: 'Minor project' },
                      { key: 'major', label: 'Major project' },
                    ].map((sec) => (
                      <button
                        key={sec.key}
                        type="button"
                        aria-pressed={section === sec.key}
                        onClick={() => setSection(sec.key)}
                        className={`${styles.segment} ${section === sec.key ? styles.segmentActive : ''}`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>
                ) : courseChapters.length > 0 ? (
                  <select
                    aria-labelledby="live-section-label"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className={styles.input}
                  >
                    {courseChapters.map((ch, idx) => (
                      <option key={ch.title || idx} value={ch.title || `Chapter ${idx + 1}`}>
                        Chapter {idx + 1}: {ch.title}
                      </option>
                    ))}
                    <option value="General Live Session">General live session</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    aria-labelledby="live-section-label"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="e.g. Chapter 1: Fundamentals"
                    className={styles.input}
                  />
                )}
                <span className={styles.hint}>
                  Students see the class under this {targetType === 'internship' ? 'track' : 'chapter'}.
                </span>
              </div>

              <div className={styles.field}>
                <label htmlFor="live-title" className={styles.label}>
                  Title
                </label>
                <input
                  id="live-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. React state and effects"
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="live-when" className={styles.label}>
                  Date and time
                </label>
                <div className={styles.inline}>
                  <input
                    id="live-when"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className={styles.input}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const isoLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                      setScheduledAt(isoLocal);
                    }}
                    className={styles.secondaryBtn}
                  >
                    Now
                  </button>
                </div>
              </div>

              <div className={styles.field}>
                <span className={styles.label}>
                  Thumbnail <span className={styles.optional}>(optional)</span>
                </span>
                <div className={styles.thumbRow}>
                  {thumbnail ? (
                    <div className={styles.thumb}>
                      <img src={thumbnail} alt="Thumbnail preview" />
                      <button
                        type="button"
                        onClick={() => setThumbnail('')}
                        className={styles.thumbRemove}
                        aria-label="Remove thumbnail"
                        title="Remove"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`${styles.thumb} ${styles.thumbEmpty}`}
                    >
                      No image
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailUpload}
                    className={styles.hiddenInput}
                  />

                  <div className={styles.field}>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={compressing}
                      className={styles.linkBtn}
                    >
                      {compressing ? 'Compressing...' : thumbnail ? 'Replace image' : 'Choose image'}
                    </button>
                    <span className={styles.hint}>16:9, 1280x720 works best. Compressed on upload.</span>
                  </div>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="live-notes" className={styles.label}>
                  Notes <span className={styles.optional}>(optional)</span>
                </label>
                <textarea
                  id="live-notes"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Topics, links or instructions for students"
                  className={styles.input}
                />
              </div>

              <div className={`${styles.footer} ${styles.footerSplit}`}>
                <button type="button" onClick={() => setModalView('list')} className={styles.secondaryBtn}>
                  Cancel
                </button>
                <div className={styles.footerGroup}>
                  <button
                    type="button"
                    disabled={submitting || compressing}
                    onClick={() => handleSubmitForm('scheduled')}
                    className={styles.secondaryBtn}
                  >
                    {editingSessionId ? 'Save as scheduled' : 'Schedule'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting || compressing}
                    onClick={() => handleSubmitForm('live')}
                    className={styles.primaryBtn}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={15} className={styles.spin} />
                        Saving...
                      </>
                    ) : editingSessionId ? (
                      'Save and start now'
                    ) : (
                      'Start now'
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
