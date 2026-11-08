'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import styles from './CrmModal.module.css';

export interface LeadFormData {
  _id?: string;
  name: string;
  phone: string;
  email?: string;
  course?: string;
  collegeName?: string;
  year?: string;
  branch?: string;
  status?: string | any;
  temperature?: 'hot' | 'warm' | 'cold';
  assignedTo?: string | null;
}

interface LeadFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: LeadFormData) => Promise<boolean>;
  lead?: LeadFormData | null; // If provided, edit mode. Else, create mode.
  availableAgents?: Array<{ _id: string; name: string }>;
  isSuperAdmin?: boolean;
}

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'follow_up', label: 'Follow up' },
  { value: 'converted', label: 'Converted' },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'no_answer', label: 'No answer' },
];

export const LeadFormModal: React.FC<LeadFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  lead,
  availableAgents = [],
  isSuperAdmin = false,
}) => {
  const [formData, setFormData] = useState<LeadFormData>({
    name: '',
    phone: '',
    email: '',
    course: '',
    collegeName: '',
    year: '',
    branch: '',
    status: 'new',
    temperature: 'warm',
    assignedTo: '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lead) {
      setFormData({
        _id: lead._id,
        name: lead.name || '',
        phone: lead.phone || '',
        email: lead.email || '',
        course: lead.course || '',
        collegeName: lead.collegeName || '',
        year: lead.year || '',
        branch: lead.branch || '',
        status: lead.status || 'new',
        temperature: lead.temperature || 'warm',
        assignedTo: lead.assignedTo || '',
      });
    } else {
      setFormData({
        name: '',
        phone: '',
        email: '',
        course: '',
        collegeName: '',
        year: '',
        branch: '',
        status: 'new',
        temperature: 'warm',
        assignedTo: '',
      });
    }
    setError(null);
  }, [lead, isOpen]);

  if (!isOpen) return null;

  const isEdit = Boolean(lead?._id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Student name is required.');
      return;
    }
    if (!formData.phone.trim()) {
      setError('Contact phone number is required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const ok = await onSave(formData);
      if (ok) {
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save lead.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.overlay} style={{ zIndex: 9999 }}>
      <div
        className={`${styles.panel} ${styles.panelWide}`}
        style={{ maxHeight: '90vh' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-form-title"
      >
        <div className={styles.header}>
          <div>
            <h2 id="lead-form-title" className={styles.title}>
              {isEdit ? 'Edit lead' : 'Add lead'}
            </h2>
            <p className={styles.subtitle}>
              {isEdit ? 'Update the student’s details and CRM status.' : 'Enter a student contact into the CRM.'}
            </p>
          </div>
          <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.body}>
          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <div className={styles.grid2}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-name">
                Student name *
              </label>
              <input
                id="lead-name"
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-phone">
                Phone number *
              </label>
              <input
                id="lead-phone"
                type="text"
                required
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-email">
                Email
              </label>
              <input
                id="lead-email"
                type="email"
                placeholder="rahul@gmail.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-course">
                Course or program
              </label>
              <input
                id="lead-course"
                type="text"
                placeholder="e.g. Frontend Developer Internship"
                value={formData.course}
                onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.grid21}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-college">
                College or university
              </label>
              <input
                id="lead-college"
                type="text"
                placeholder="e.g. IIT Delhi, MNNIT"
                value={formData.collegeName}
                onChange={(e) => setFormData({ ...formData, collegeName: e.target.value })}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-year">
                Year of study
              </label>
              <input
                id="lead-year"
                type="text"
                placeholder="e.g. 2nd Year, 2025"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-status">
                Calling status
              </label>
              <select
                id="lead-status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className={styles.select}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-temperature">
                Temperature
              </label>
              <select
                id="lead-temperature"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: e.target.value as any })}
                className={styles.select}
              >
                <option value="hot">Hot</option>
                <option value="warm">Warm</option>
                <option value="cold">Cold</option>
              </select>
            </div>
          </div>

          {availableAgents.length > 0 && (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="lead-assigned">
                Assigned counselor
              </label>
              <select
                id="lead-assigned"
                value={formData.assignedTo || ''}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                className={styles.select}
              >
                <option value="">Unassigned (open for claiming)</option>
                {availableAgents.map((ag) => (
                  <option key={ag._id} value={ag._id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={styles.actions}>
            <button type="button" onClick={onClose} disabled={saving} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={styles.btnPrimary}
              style={{ cursor: saving ? 'wait' : undefined }}
            >
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
