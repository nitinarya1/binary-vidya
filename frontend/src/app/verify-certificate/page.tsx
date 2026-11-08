'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './verify.module.css';
import Footer from '../../components/Footer';

// One sample per credential type. Each opens the full certificate viewer on that type.
const SAMPLE_CERTS = [
  {
    id: 'BV-CERT-FRONTEND-2026',
    type: 'internship',
    label: 'Internship certificate',
    title: 'Certificate of Internship',
    sub: 'Completion',
    desc: 'Awarded after the 2-month industrial internship.',
  },
  {
    id: 'BV-CERT-FULLSTACK-9842',
    type: 'training',
    label: 'Training certificate',
    title: 'Certificate of Training',
    sub: 'Completion',
    desc: 'For completing the live weekend training.',
  },
  {
    id: 'BV-CERT-DEVOPS-5120',
    type: 'lor',
    label: 'Letter of recommendation',
    title: 'Letter of Recommendation',
    sub: 'Official endorsement',
    desc: 'Signed by lead mentors for strong performers.',
  },
  {
    id: 'BV-CERT-AI-3301',
    type: 'excellence',
    label: 'Certificate of excellence',
    title: 'Certificate of Excellence',
    sub: 'Outstanding merit',
    desc: 'For top performers in a cohort.',
  },
] as const;

export default function VerifyCertificatePage() {
  const router = useRouter();
  const [certId, setCertId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerify = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = certId.trim();
    if (!cleanId) {
      setErrorMsg('Enter a certificate ID to continue.');
      return;
    }
    setErrorMsg('');
    setIsVerifying(true);
    router.push(`/certificates/${encodeURIComponent(cleanId)}`);
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.wrap}>
          <h1 className={styles.title}>Verify a certificate</h1>
          <p className={styles.lead}>
            Check a certificate, 2-month internship letter or letter of recommendation issued by Binary Vidya. Every
            credential has a unique ID printed on it. Enter it below to see the official record.
          </p>

          <form onSubmit={handleVerify} className={styles.searchForm}>
            <label htmlFor="cert-id" className={styles.label}>Certificate ID</label>
            <div className={styles.searchRow}>
              <input
                id="cert-id"
                type="text"
                value={certId}
                onChange={(e) => {
                  setCertId(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="e.g. BV-CERT-FRONTEND-2026"
                className={styles.searchInput}
                aria-invalid={!!errorMsg}
                aria-describedby={errorMsg ? 'cert-id-error' : undefined}
                autoComplete="off"
                spellCheck={false}
                autoFocus
              />
              <button type="submit" disabled={isVerifying} className={styles.verifyBtn}>
                {isVerifying ? 'Checking…' : 'Verify'}
              </button>
            </div>
            {errorMsg && (
              <p id="cert-id-error" className={styles.errorMessage} role="alert">
                {errorMsg}
              </p>
            )}
          </form>
        </div>
      </section>

      <section className={styles.samplesSection} aria-labelledby="sample-certs-title">
        <div className={styles.wrap}>
          <h2 id="sample-certs-title" className={styles.samplesTitle}>Sample credentials</h2>
          <p className={styles.samplesLead}>
            This is what each type looks like. Open one to see how a verified record is shown.
          </p>

          <div className={styles.sampleGrid}>
            {SAMPLE_CERTS.map((c) => (
              <Link
                key={c.id}
                href={`/certificates/${c.id}?type=${c.type}`}
                className={styles.sampleCard}
                aria-label={`View sample ${c.label}`}
              >
                {/* Miniature certificate drawn in CSS */}
                <div className={styles.miniCert} aria-hidden="true">
                  <div className={`${styles.miniFrame} ${c.type === 'lor' ? styles.miniLetter : ''}`}>
                    <span className={styles.miniBrand}>Binary Vidya</span>
                    <span className={styles.miniTitle}>{c.title}</span>
                    <span className={styles.miniSub}>{c.sub}</span>
                    <span className={styles.miniLead}>Presented to</span>
                    <span className={styles.miniName}>Aarav Sharma</span>
                    <span className={styles.miniLines}>
                      <i />
                      <i />
                      {c.type === 'lor' && <i />}
                    </span>
                    <span className={styles.miniFoot}>
                      <span className={styles.miniSign} />
                      <span className={styles.miniSeal} />
                      <span className={styles.miniSign} />
                    </span>
                  </div>
                </div>

                <div className={styles.sampleMeta}>
                  <span className={styles.sampleType}>{c.label}</span>
                  <span className={styles.sampleDesc}>{c.desc}</span>
                  <code className={styles.sampleCode}>{c.id}</code>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
