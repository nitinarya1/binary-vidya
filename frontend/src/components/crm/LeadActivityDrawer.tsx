'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import styles from './CrmModal.module.css';
import { TemperatureBadge } from './TemperatureBadge';

interface LeadActivityDrawerProps {
  leadId: string | null;
  onClose: () => void;
  onOpenDisposition: (lead: any) => void;
  onOpenSendLink: (lead: any) => void;
}

export const LeadActivityDrawer: React.FC<LeadActivityDrawerProps> = ({
  leadId,
  onClose,
  onOpenDisposition,
  onOpenSendLink,
}) => {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!leadId) {
      setData(null);
      return;
    }

    let isMounted = true;
    setLoading(true);

    fetch(`/api/crm/leads/${leadId}/history`, { credentials: 'include' })
      .then((res) => res.json())
      .then((resData) => {
        if (isMounted && resData.success) {
          setData(resData);
        }
      })
      .catch((err) => console.error('Failed to fetch lead history:', err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [leadId]);

  if (!leadId) return null;

  const lead = data?.lead;
  const timeline = data?.timeline || [];

  const handleWhatsApp = () => {
    if (!lead?.phone) return;
    const cleanPhone = lead.phone.replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    const text = encodeURIComponent(
      `Hi ${lead.name}, this is regarding your inquiry for ${lead.course || 'the course'} at Binary Vidya. When is a good time to connect for a quick 5-min counselling roadmap?`
    );
    window.open(`https://wa.me/${phoneWithCountry}?text=${text}`, '_blank');
  };

  return (
    <div className={styles.drawerOverlay} style={{ zIndex: 9500 }} onClick={onClose}>
      <div
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-drawer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <div className={styles.drawerTitle}>
              <h2 id="lead-drawer-title">{lead ? lead.name : 'Lead activity'}</h2>
              {lead && <TemperatureBadge createdAt={lead.createdAt} />}
            </div>
            {lead && (
              <div className={styles.contact}>
                <a href={`tel:${lead.phone}`} className={styles.phoneLink}>
                  {lead.phone}
                </a>
                {lead.email && <span> · {lead.email}</span>}
              </div>
            )}
          </div>
          <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {lead && (
          <div className={styles.toolbar}>
            <button
              type="button"
              onClick={() => onOpenDisposition(lead)}
              className={`${styles.btnPrimary} ${styles.btnSmall}`}
            >
              Log call
            </button>
            <button type="button" onClick={handleWhatsApp} className={`${styles.btnSecondary} ${styles.btnSmall}`}>
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => onOpenSendLink(lead)}
              className={`${styles.btnSecondary} ${styles.btnSmall}`}
            >
              Send link
            </button>
          </div>
        )}

        <div className={styles.body}>
          {loading ? (
            <p className={styles.muted}>Loading lead history...</p>
          ) : !lead ? (
            <p className={styles.muted}>No details found.</p>
          ) : (
            <div>
              <h3 className={styles.sectionTitle}>Student</h3>
              <dl className={styles.profile}>
                <div>
                  <dt>College</dt>
                  <dd>{lead.collegeName || 'Not given'}</dd>
                </div>
                <div>
                  <dt>Year and branch</dt>
                  <dd>{[lead.year, lead.branch].filter(Boolean).join(' · ') || 'Not given'}</dd>
                </div>
                <div>
                  <dt>Course</dt>
                  <dd>{lead.course || 'Not given'}</dd>
                </div>
                <div>
                  <dt>Counselor</dt>
                  <dd>{lead.assignedAgentName || 'Unassigned'}</dd>
                </div>
                {lead.followUpAt && (
                  <div className={styles.profileFull}>
                    <dt>Callback scheduled</dt>
                    <dd>
                      {new Date(lead.followUpAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </dd>
                  </div>
                )}
              </dl>

              <h3 className={styles.sectionTitle}>Activity</h3>

              {timeline.length === 0 ? (
                <p className={styles.muted} style={{ padding: 0 }}>No activity recorded yet.</p>
              ) : (
                <ol className={styles.timeline}>
                  {timeline.map((item: any, idx: number) => (
                    <li
                      key={idx}
                      className={`${styles.event} ${styles.tone}`}
                      data-status={item.type === 'created' || item.type === 'payment_link' ? item.type : 'other'}
                    >
                      <div className={styles.eventHead}>
                        <span className={styles.eventTitle}>{item.title}</span>
                        <span className={styles.eventTime}>
                          {new Date(item.timestamp).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {item.description && <div className={styles.eventText}>{item.description}</div>}
                      <div className={styles.eventBy}>By {item.actor}</div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
