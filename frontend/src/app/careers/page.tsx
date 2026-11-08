'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import styles from './careers.module.css';
import Footer from '../../components/Footer';

interface JobOpening {
  id: string;
  title: string;
  slug: string;
  department: string;
  employmentType: string;
  location: string;
  experience: string;
  salary: string;
  description: string;
  requirements?: string[];
  status: string;
}

const PERKS = [
  {
    title: 'Remote',
    desc: 'Work from anywhere in India, on flexible hours that leave room for focused work.',
  },
  {
    title: 'Pay',
    desc: 'Competitive salaries and performance bonuses. Equity options for core leadership roles.',
  },
  {
    title: 'Mentoring',
    desc: 'You help college students and freshers get ready for their first software jobs.',
  },
  {
    title: 'Learning budget',
    desc: 'A yearly allowance for books, cloud certifications (AWS/GCP), conferences and home office gear.',
  },
];

export default function CareersPage() {
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState('all');
  const [activeJobModal, setActiveJobModal] = useState<JobOpening | null>(null);
  const [applySubmitted, setApplySubmitted] = useState(false);
  const [applyForm, setApplyForm] = useState({
    name: '',
    email: '',
    phone: '',
    resumeLink: '',
    notes: '',
  });

  useEffect(() => {
    async function loadCareers() {
      try {
        setLoading(true);
        const res = await fetch('/api/careers');
        const data = await res.json();
        if (data.success && Array.isArray(data.careers)) {
          setJobs(data.careers);
        }
      } catch (err) {
        console.error('Failed to load careers:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCareers();
  }, []);

  useEffect(() => {
    if (!activeJobModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveJobModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeJobModal]);

  const departments = ['all', ...Array.from(new Set(jobs.map((j) => j.department)))];

  const filteredJobs = jobs.filter((j) => {
    if (selectedDept !== 'all' && j.department !== selectedDept) return false;
    return true;
  });

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApplySubmitted(true);
    setTimeout(() => {
      setApplySubmitted(false);
      setActiveJobModal(null);
      setApplyForm({ name: '', email: '', phone: '', resumeLink: '', notes: '' });
      alert("Application received. We'll review your profile within 48 hours.");
    }, 1200);
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.wrap}>
          <h1 className={styles.heroTitle}>Work at Binary Vidya</h1>
          <p className={styles.heroLead}>
            We run live weekend coding classes and internships for engineering students. The team is small and
            fully remote. If you like teaching or building software, have a look at the open roles below.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`${styles.wrap} ${styles.split}`}>
          <h2 className={styles.sectionTitle}>What you get</h2>
          <dl className={styles.perkList}>
            {PERKS.map((p) => (
              <div key={p.title} className={styles.perkRow}>
                <dt>{p.title}</dt>
                <dd>{p.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="openings" className={`${styles.section} ${styles.sectionAlt}`}>
        <div className={styles.wrap}>
          <h2 className={styles.sectionTitle}>Open roles</h2>

          {departments.length > 2 && (
            <div className={styles.filterBar} role="group" aria-label="Filter by team">
              {departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  aria-pressed={selectedDept === dept}
                  className={`${styles.filterBtn} ${selectedDept === dept ? styles.filterBtnActive : ''}`}
                >
                  {dept === 'all' ? 'All' : dept}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <p className={styles.note}>Loading roles…</p>
          ) : filteredJobs.length === 0 ? (
            <p className={styles.note}>
              There are no open roles right now. You can still send your CV to{' '}
              <a href="mailto:careers@binaryvidya.com" className={styles.inlineLink}>careers@binaryvidya.com</a>.
            </p>
          ) : (
            <ul className={styles.jobsList}>
              {filteredJobs.map((job) => (
                <li key={job.id} className={styles.jobRow}>
                  <div className={styles.jobInfo}>
                    <p className={styles.jobDept}>
                      {job.department} · {job.employmentType}
                    </p>
                    <h3 className={styles.jobTitle}>{job.title}</h3>
                    <p className={styles.jobDesc}>{job.description}</p>
                    <dl className={styles.jobFacts}>
                      <div>
                        <dt>Location</dt>
                        <dd>{job.location}</dd>
                      </div>
                      <div>
                        <dt>Experience</dt>
                        <dd>{job.experience}</dd>
                      </div>
                      <div>
                        <dt>Salary</dt>
                        <dd>{job.salary}</dd>
                      </div>
                    </dl>
                  </div>
                  <div className={styles.jobAction}>
                    <button type="button" onClick={() => setActiveJobModal(job)} className={styles.applyBtn}>
                      Apply
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!loading && filteredJobs.length > 0 && (
            <p className={styles.footNote}>
              Questions about a role? Write to{' '}
              <a href="mailto:careers@binaryvidya.com" className={styles.inlineLink}>careers@binaryvidya.com</a>.
            </p>
          )}
        </div>
      </section>

      {activeJobModal && (
        <div className={styles.modalOverlay} onClick={() => setActiveJobModal(null)}>
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 id="apply-title" className={styles.modalJobTitle}>
                  Apply for {activeJobModal.title}
                </h3>
                <p className={styles.modalMeta}>
                  {activeJobModal.department} · {activeJobModal.location} · {activeJobModal.salary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJobModal(null)}
                className={styles.modalCloseBtn}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label htmlFor="apply-name">Full name</label>
                <input
                  id="apply-name"
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={applyForm.name}
                  onChange={(e) => setApplyForm({ ...applyForm, name: e.target.value })}
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="apply-email">Email</label>
                  <input
                    id="apply-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={applyForm.email}
                    onChange={(e) => setApplyForm({ ...applyForm, email: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label htmlFor="apply-phone">Phone or WhatsApp</label>
                  <input
                    id="apply-phone"
                    type="tel"
                    required
                    placeholder="+91 9876543210"
                    value={applyForm.phone}
                    onChange={(e) => setApplyForm({ ...applyForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="apply-resume">Resume or portfolio link</label>
                <input
                  id="apply-resume"
                  type="url"
                  required
                  placeholder="Google Drive, LinkedIn or GitHub URL"
                  value={applyForm.resumeLink}
                  onChange={(e) => setApplyForm({ ...applyForm, resumeLink: e.target.value })}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="apply-notes">
                  Anything you want us to know <span className={styles.optional}>(optional)</span>
                </label>
                <textarea
                  id="apply-notes"
                  rows={3}
                  placeholder="A few lines about your experience."
                  value={applyForm.notes}
                  onChange={(e) => setApplyForm({ ...applyForm, notes: e.target.value })}
                />
              </div>

              <div className={styles.modalActions}>
                <button type="button" onClick={() => setActiveJobModal(null)} className={styles.cancelBtn}>
                  Cancel
                </button>
                <button type="submit" disabled={applySubmitted} className={styles.submitBtn}>
                  {applySubmitted ? 'Sending…' : 'Send application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
