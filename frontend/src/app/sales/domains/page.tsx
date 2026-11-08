'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
import styles from '../sales-tools.module.css';
import { ExternalLink, RefreshCw, X } from 'lucide-react';

interface DomainItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  isActive: boolean;
  createdAt?: string;
}

export default function CounsellingDomainsManagementPage() {
  const { crmUser, loading: authLoading } = useCrm();
  const router = useRouter();

  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDomain, setEditingDomain] = useState<DomainItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formOrder, setFormOrder] = useState<number>(100);
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  // Delete Confirm State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !crmUser) {
      router.replace('/sales/login');
    }
  }, [authLoading, crmUser, router]);

  const fetchDomains = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/counselling/domains?all=true');
      const data = await res.json();
      if (data.success && Array.isArray(data.domains)) {
        setDomains(data.domains);
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to load domains.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error loading domains.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (crmUser) {
      fetchDomains();
    }
  }, [crmUser]);

  const openCreateModal = () => {
    setEditingDomain(null);
    setFormName('');
    setFormDescription('');
    setFormOrder((domains.length + 1) * 10);
    setFormIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (dom: DomainItem) => {
    setEditingDomain(dom);
    setFormName(dom.name);
    setFormDescription(dom.description || '');
    setFormOrder(dom.order || 0);
    setFormIsActive(dom.isActive !== false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setNotice({ type: 'error', text: 'Please enter a domain name.' });
      return;
    }

    setSaving(true);
    try {
      if (editingDomain) {
        // Update
        const res = await fetch(`/api/counselling/domains/${editingDomain.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            description: formDescription.trim(),
            order: Number(formOrder),
            isActive: formIsActive,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setNotice({ type: 'success', text: `Domain "${formName}" updated successfully.` });
          setModalOpen(false);
          fetchDomains();
        } else {
          setNotice({ type: 'error', text: data.message || 'Failed to update domain.' });
        }
      } else {
        // Create
        const res = await fetch('/api/counselling/domains', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            description: formDescription.trim(),
            order: Number(formOrder),
            isActive: formIsActive,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setNotice({ type: 'success', text: `Domain "${formName}" created successfully.` });
          setModalOpen(false);
          fetchDomains();
        } else {
          setNotice({ type: 'error', text: data.message || 'Failed to create domain.' });
        }
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error saving domain.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/counselling/domains/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setNotice({ type: 'success', text: 'Domain deleted successfully.' });
        setDeleteConfirmId(null);
        fetchDomains();
      } else {
        setNotice({ type: 'error', text: data.message || 'Failed to delete domain.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error deleting domain.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (dom: DomainItem) => {
    try {
      const res = await fetch(`/api/counselling/domains/${dom.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !dom.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setNotice({
          type: 'success',
          text: `"${dom.name}" is now ${!dom.isActive ? 'Active' : 'Inactive'}.`,
        });
        fetchDomains();
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error updating status.' });
    }
  };

  const filteredDomains = domains.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    (d.description && d.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        <div className={styles.pageHead}>
          <div>
            <h1 className={styles.pageTitle}>Internship domains</h1>
            <p className={styles.pageIntro}>
              {domains.length} domain{domains.length !== 1 ? 's' : ''}. Changes here show up straight away on the
              public{' '}
              <Link href="/get-counselling" target="_blank" className={styles.inlineLink}>
                internship application form
              </Link>{' '}
              and across the CRM.
            </p>
          </div>

          <div className={styles.headActions}>
            <Link href="/get-counselling" target="_blank" className={styles.textLink}>
              View live form
              <ExternalLink size={13} />
            </Link>
            <button type="button" onClick={openCreateModal} className={styles.primaryBtn}>
              Add domain
            </button>
          </div>
        </div>

        {notice && (
          <div className={notice.type === 'success' ? styles.noticeSuccess : styles.noticeError} role="status">
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className={styles.noticeClose}
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className={styles.toolbar}>
          <input
            type="search"
            placeholder="Search domains"
            aria-label="Search domains"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${styles.input} ${styles.search}`}
          />

          <button type="button" onClick={fetchDomains} className={styles.textBtn}>
            <RefreshCw size={13} className={loading ? styles.spinning : undefined} />
            Refresh
          </button>
        </div>

        <section className={styles.panel}>
          {loading ? (
            <div className={styles.emptyState}>Loading domains...</div>
          ) : filteredDomains.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyTitle}>No domains found</div>
              <div>
                {search ? 'Try clearing your search.' : 'Use "Add domain" to create the first one.'}
              </div>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Slug</th>
                    <th className={styles.num}>Order</th>
                    <th>Status on form</th>
                    <th className={styles.alignRight}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDomains.map((dom) => (
                    <tr key={dom.id}>
                      <td>
                        <div className={styles.cellMain}>{dom.name}</div>
                        {dom.description && <div className={styles.cellSub}>{dom.description}</div>}
                      </td>

                      <td className={styles.mono}>
                        {dom.slug || dom.name.toLowerCase().replace(/\s+/g, '-')}
                      </td>

                      <td className={styles.num}>{dom.order || 0}</td>

                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(dom)}
                          title="Click to switch status"
                          className={`${styles.statusToggle} ${dom.isActive ? styles.statusActive : ''}`}
                        >
                          <span className={styles.statusDot} />
                          {dom.isActive ? 'Active' : 'Hidden'}
                        </button>
                      </td>

                      <td className={styles.alignRight}>
                        <div className={styles.rowActions}>
                          <button type="button" onClick={() => openEditModal(dom)} className={styles.textBtn}>
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(dom.id)}
                            className={styles.textBtnDanger}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {modalOpen && (
          <div className={styles.backdrop}>
            <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="domain-modal-title">
              <div className={styles.modalHead}>
                <h3 id="domain-modal-title" className={styles.modalTitle}>
                  {editingDomain ? 'Edit domain' : 'Add domain'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={styles.iconBtn}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSave} className={styles.form}>
                <div>
                  <label className={styles.label} htmlFor="domain-name">
                    Domain name <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="domain-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Artificial Intelligence & Robotics"
                    required
                    className={styles.input}
                  />
                </div>

                <div>
                  <label className={styles.label} htmlFor="domain-description">
                    Short description <span className={styles.optional}>(optional)</span>
                  </label>
                  <input
                    id="domain-description"
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="e.g. Deep learning, neural networks, computer vision"
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGridTwo}>
                  <div>
                    <label className={styles.label} htmlFor="domain-order">
                      Sort order
                    </label>
                    <input
                      id="domain-order"
                      type="number"
                      value={formOrder}
                      onChange={(e) => setFormOrder(Number(e.target.value))}
                      className={styles.input}
                    />
                  </div>

                  <div>
                    <label className={styles.label} htmlFor="domain-status">
                      Status
                    </label>
                    <select
                      id="domain-status"
                      value={formIsActive ? 'active' : 'inactive'}
                      onChange={(e) => setFormIsActive(e.target.value === 'active')}
                      className={styles.input}
                    >
                      <option value="active">Active (visible)</option>
                      <option value="inactive">Inactive (hidden)</option>
                    </select>
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button type="button" onClick={() => setModalOpen(false)} className={styles.secondaryBtn}>
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className={styles.primaryBtn}>
                    {saving ? 'Saving...' : editingDomain ? 'Save changes' : 'Create domain'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {deleteConfirmId && (
          <div className={`${styles.backdrop} ${styles.backdropTop}`}>
            <div className={styles.modalSmall} role="alertdialog" aria-modal="true" aria-labelledby="domain-delete-title">
              <h3 id="domain-delete-title" className={`${styles.modalTitle} ${styles.spacedTitle}`}>
                Delete this domain?
              </h3>
              <p className={styles.modalText}>
                It will be removed from the counselling options and from the public form straight away.
              </p>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(null)}
                  disabled={deleting}
                  className={styles.secondaryBtn}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(deleteConfirmId)}
                  disabled={deleting}
                  className={styles.dangerBtn}
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
