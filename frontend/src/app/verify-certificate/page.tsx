'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Search,
  ArrowRight,
} from 'lucide-react';
import styles from './verify.module.css';
import Navbar from '../../components/Navbar';

const SAMPLE_CERT_IDS = [
  'BV-CERT-FRONTEND-2026',
  'BV-CERT-FULLSTACK-9842',
  'BV-CERT-DEVOPS-5120',
  'BV-CERT-AI-3301',
];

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
    label: 'Letter of Recommendation (LOR)',
    title: 'Letter of Recommendation',
    sub: 'Official endorsement',
    desc: 'Signed by lead mentors for strong performers.',
  },
  {
    id: 'BV-CERT-AI-3301',
    type: 'excellence',
    label: 'Certificate of Excellence',
    title: 'Certificate of Excellence',
    sub: 'Outstanding merit & honors',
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

  const handleQuickSample = (id: string) => {
    setCertId(id);
    setErrorMsg('');
    setIsVerifying(true);
    router.push(`/certificates/${encodeURIComponent(id)}`);
  };

  return (
    <div className={styles.container}>

      {/* Main Verification Card */}
      <main className={styles.main}>
        <div className={styles.heroSection}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '18px' }}>
            <img
              src="/images/binary-vidya-icon-192.png?v=4"
              alt="Binary Vidya seal"
              style={{ height: '64px', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(234, 88, 12, 0.2))' }}
            />
          </div>
          <div className={styles.badge}>
            <ShieldCheck size={16} /> Credential verification
          </div>
          <h1 className={styles.title}>
            Verify a <span className={styles.titleGradient}>Binary Vidya credential</span>
          </h1>
          <p className={styles.subtitle}>
            Check any certificate, 2-month internship experience letter or letter of recommendation issued by Binary Vidya. Each one is tamper-proof.
          </p>

          <div className={styles.searchCard}>
            <form onSubmit={handleVerify} className={styles.searchForm}>
              <div className={styles.inputWrapper}>
                <Search size={20} className={styles.searchIcon} />
                <input
                  type="text"
                  value={certId}
                  onChange={(e) => {
                    setCertId(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Certificate ID, e.g. BV-CERT-FRONTEND-2026"
                  className={styles.searchInput}
                  autoFocus
                />
              </div>
              <button type="submit" disabled={isVerifying} className={styles.verifyBtn}>
                {isVerifying ? 'Verifying…' : 'Verify'} <ArrowRight size={16} />
              </button>
            </form>

            {errorMsg && <div className={styles.errorMessage}>{errorMsg}</div>}

            <div className={styles.samplesWrapper}>
              <span className={styles.sampleLabel}>Try a sample:</span>
              <div className={styles.sampleBadges}>
                {SAMPLE_CERT_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleQuickSample(id)}
                    className={styles.sampleBadgeBtn}
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sample certificates gallery */}
        <section className={styles.samplesSection} aria-labelledby="sample-certs-title">
          <header className={styles.samplesHead}>
            <h2 id="sample-certs-title" className={styles.samplesTitle}>Sample certificates</h2>
            <p className={styles.samplesLead}>
              See what each credential looks like. Every one carries a unique ID that anyone can verify here.
            </p>
          </header>

          <div className={styles.sampleGrid} data-reveal-stagger>
            {SAMPLE_CERTS.map((c) => (
              <Link
                key={c.id}
                href={`/certificates/${c.id}?type=${c.type}`}
                className={styles.sampleCard}
                aria-label={`View sample ${c.label}`}
              >
                {/* Miniature certificate drawn in CSS */}
                <div className={`${styles.miniCert} ${styles[`mini_${c.type}`]}`} aria-hidden="true">
                  <div className={styles.miniFrame}>
                    <div className={styles.miniBrand}>
                      <img src="/images/binary-vidya-icon-48.png?v=4" alt="" />
                      <span>Binary Vidya</span>
                    </div>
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
                  <span className={styles.sampleFootRow}>
                    <code className={styles.sampleCode}>{c.id}</code>
                    <span className={styles.viewSample}>
                      View <ArrowRight size={14} />
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerWrapper}>
          <div className={styles.footerBrand}>
            <img
              src="/images/binary-vidya-icon-192.png?v=4"
              alt="Binary Vidya"
              className={styles.footerLogoImg}
            />
            <p>
              Binary Vidya Technical Academy • Verifiable software engineering credentials and 2-month industrial internships.
            </p>
          </div>
          <div className={styles.footerLinks}>
            <Link href="/">Home</Link>
            <Link href="/#courses">Courses</Link>
            <Link href="/training-and-internship">Training &amp; Internships</Link>
            <Link href="/careers">Careers</Link>
            <Link href="/login">Sign in</Link>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <div>&copy; {new Date().getFullYear()} Binary Vidya Inc. All rights reserved.</div>
          <div>Official credential registry</div>
        </div>
      </footer>
    </div>
  );
}
