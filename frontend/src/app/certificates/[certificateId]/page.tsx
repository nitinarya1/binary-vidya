'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import styles from './certificate.module.css';
import { Download, ArrowLeft, ExternalLink } from 'lucide-react';

interface CertificateData {
  certificateId: string;
  studentName: string;
  courseTitle: string;
  courseSlug?: string;
  batchName?: string;
  instructor?: string;
  issuedAt?: string;
  grade?: string;
  status?: string;
  verificationUrl?: string;
  /** Demo certificate for the reserved sample IDs; not issued to a real person. */
  isSample?: boolean;
}

type CredentialType = 'internship' | 'training' | 'lor' | 'excellence';

export default function CertificateDetailPage() {
  const params = useParams();
  const certificateId = params?.certificateId as string;

  const [cert, setCert] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [credentialType, setCredentialType] = useState<CredentialType>('internship');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [scaleMode, setScaleMode] = useState<'fit' | 'full'>('fit');
  const [scaleFactor, setScaleFactor] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      if (typeof window === 'undefined') return;
      const width = window.innerWidth;
      if (width < 1040) {
        const padding = width < 600 ? 24 : 40;
        const availableWidth = width - padding;
        const newScale = Math.min(1, Math.max(0.28, availableWidth / 1000));
        setScaleFactor(newScale);
      } else {
        setScaleFactor(1);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    async function loadCertificate() {
      if (!certificateId) return;
      try {
        setLoading(true);
        const res = await fetch(`/api/certificates/${encodeURIComponent(certificateId)}`);
        const data = await res.json();

        if (data.success && data.certificate) {
          setCert(data.certificate);

          // Open the type asked for in ?type= (used by the sample gallery), else infer it
          const requested = new URLSearchParams(window.location.search).get('type');
          const titleLower = (data.certificate.courseTitle || '').toLowerCase();
          if (requested === 'internship' || requested === 'training' || requested === 'lor' || requested === 'excellence') {
            setCredentialType(requested);
          } else if (titleLower.includes('training') && !titleLower.includes('internship')) {
            setCredentialType('training');
          } else {
            setCredentialType('internship');
          }
        } else {
          setErrorMsg(data.message || 'Certificate not found.');
        }
      } catch (err: any) {
        console.error('Failed to fetch certificate:', err);
        setErrorMsg('We couldn’t load this certificate. Check the ID and try again.');
      } finally {
        setLoading(false);
      }
    }
    loadCertificate();
  }, [certificateId]);

  // Generate Real QR Code for instant phone camera verification
  useEffect(() => {
    if (!cert?.certificateId) return;

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://binaryvidya.com';
    const verifyUrl = `${origin}/certificates/${encodeURIComponent(cert.certificateId)}`;

    QRCode.toDataURL(
      verifyUrl,
      {
        width: 140,
        margin: 1,
        color: {
          dark: '#1c1917',
          light: '#ffffff',
        },
      },
      (err, url) => {
        if (!err && url) {
          setQrDataUrl(url);
        }
      }
    );
  }, [cert?.certificateId]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleShareLinkedIn = () => {
    if (!cert) return;
    const certUrl = encodeURIComponent(window.location.href);
    const certName = encodeURIComponent(`${cert.courseTitle} - Binary Vidya`);
    const issueYear = cert.issuedAt ? new Date(cert.issuedAt).getFullYear() : new Date().getFullYear();
    const issueMonth = cert.issuedAt ? new Date(cert.issuedAt).getMonth() + 1 : new Date().getMonth() + 1;
    const shareUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${certName}&organizationName=Binary+Vidya&issueYear=${issueYear}&issueMonth=${issueMonth}&certUrl=${certUrl}&certId=${encodeURIComponent(
      cert.certificateId
    )}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  // Clean domain name from course title (e.g. "AI-ML", "Frontend Web Development")
  const cleanDomain = useMemo(() => {
    if (!cert?.courseTitle) return 'AI-ML & FULL STACK DEVELOPMENT';
    let cleaned = cert.courseTitle
      .replace(/2-month industrial internship/i, '')
      .replace(/training & internship/i, '')
      .replace(/industrial internship/i, '')
      .replace(/masterclass/i, '')
      .replace(/weekend cohort/i, '')
      .trim();
    // Drop a dangling joiner left behind by the removals above (e.g. "Frontend Web Development &")
    cleaned = cleaned.replace(/[\s—–&-]+$/, '').trim();
    return cleaned.toUpperCase() || 'FRONTEND WEB DEVELOPMENT';
  }, [cert?.courseTitle]);

  // Dynamic Content depending on selected credential type
  const credentialConfig = useMemo(() => {
    const name = cert?.studentName || 'RECIPIENT NAME';

    switch (credentialType) {
      case 'training':
        return {
          mainTitle: 'CERTIFICATE OF TRAINING',
          subTitle: 'COMPLETION',
          presentation: 'This is presented to',
          completionLead: 'for successfully completing Intensive Technical Training in',
          appraisal: `During this technical program, ${name} demonstrated solid proficiency in core fundamentals, system architecture, and production engineering. The practical assignments and hands-on modules were evaluated and successfully completed.`,
        };
      case 'lor':
        return {
          mainTitle: 'LETTER OF RECOMMENDATION',
          subTitle: 'OFFICIAL ENDORSEMENT',
          presentation: 'This letter of recommendation is proudly presented to:',
          completionLead: 'in recognition of exemplary technical competence and dedication in',
          appraisal: `During the tenure of this program, ${name} demonstrated exceptional problem-solving skills, architectural rigor, and professional diligence. The practical capstone contributions and project deliverables were thoroughly evaluated and found exceptional. We strongly recommend them for upcoming engineering roles.`,
        };
      case 'excellence':
        return {
          mainTitle: 'CERTIFICATE OF EXCELLENCE',
          subTitle: 'OUTSTANDING MERIT & HONORS',
          presentation: 'This is presented to',
          completionLead: 'in recognition of outstanding academic performance and merit in',
          appraisal: `Awarded to ${name} for ranking among top cohort performers with stellar technical mastery, exemplary commitment, and distinguished contribution in high-performance application engineering.`,
        };
      case 'internship':
      default:
        return {
          mainTitle: 'CERTIFICATE OF INTERNSHIP',
          subTitle: 'COMPLETION',
          presentation: 'This is presented to',
          completionLead: 'for successfully completing 2-Months internship/Training in',
          appraisal: `During this program, ${name} demonstrated solid proficiency in ${cleanDomain}. The practical capstone contributions and project deliverables were evaluated and found exceptional.`,
        };
    }
  }, [credentialType, cert?.studentName, cleanDomain]);

  const CREDENTIAL_TABS: { id: CredentialType; label: string }[] = [
    { id: 'internship', label: 'Internship certificate' },
    { id: 'training', label: 'Training certificate' },
    { id: 'lor', label: 'Letter of recommendation' },
    { id: 'excellence', label: 'Certificate of excellence' },
  ];

  if (loading) {
    return (
      <div className={styles.pageContainer}>
        <div className={styles.statusPanel} role="status">
          <h1 className={styles.statusTitle}>Loading certificate…</h1>
          <p className={styles.statusText}>Checking ID {certificateId}</p>
        </div>
      </div>
    );
  }

  if (errorMsg || !cert) {
    return (
      <div className={styles.pageContainer}>
        <div className={styles.statusPanel}>
          <h1 className={styles.statusTitle}>Certificate not found</h1>
          <p className={styles.statusText}>
            {errorMsg || 'We couldn’t find this certificate in our records.'}
          </p>
          <p className={styles.statusText}>
            ID checked: <span className={styles.mono}>{certificateId}</span>
          </p>
          <div className={styles.statusActions}>
            <Link href="/verify-certificate" className={styles.primaryBtn}>
              Try another ID
            </Link>
            <Link href="/my-learning" className={styles.textLink}>
              Go to my learning
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const originHost = typeof window !== 'undefined' ? window.location.host : 'binaryvidya.com';
  const issuedOn = cert.issuedAt
    ? new Date(cert.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const scaled = scaleMode === 'fit' && scaleFactor < 1;

  return (
    <div className={styles.pageContainer}>
      <div className={styles.toolbar}>
        <Link href="/my-learning" className={styles.backLink}>
          <ArrowLeft size={15} /> My learning
        </Link>

        <div className={styles.actionsGroup}>
          {scaleFactor < 1 && (
            <button type="button" onClick={() => setScaleMode(scaleMode === 'fit' ? 'full' : 'fit')} className={styles.textBtn}>
              {scaleMode === 'fit' ? 'Actual size' : 'Fit to screen'}
            </button>
          )}
          <button type="button" onClick={handleShareLinkedIn} className={styles.textBtn}>
            Add to LinkedIn <ExternalLink size={13} />
          </button>
          <button type="button" onClick={handleCopyLink} className={styles.secondaryBtn} aria-live="polite">
            {copied ? 'Link copied' : 'Copy link'}
          </button>
          <button type="button" onClick={handlePrint} className={styles.primaryBtn} id="download-certificate-btn">
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      <div className={styles.typeTabs} role="tablist" aria-label="Document type">
        {CREDENTIAL_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={credentialType === t.id}
            onClick={() => setCredentialType(t.id)}
            className={`${styles.typeTab} ${credentialType === t.id ? styles.typeTabActive : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {cert?.isSample && (
        <p className={styles.sampleNotice} role="note">
          This is a sample showing what a Binary Vidya certificate looks like. It was not issued to a real person.
        </p>
      )}

      {/* The printable certificate */}
      <div className={styles.certificateWrapper}>
        <div
          className={styles.scaleContainer}
          style={{
            width: scaled ? `${Math.round(1000 * scaleFactor)}px` : '1000px',
            height: scaled ? `${Math.round(707 * scaleFactor)}px` : '707px',
          }}
        >
          <div
            className={styles.certCard}
            style={{
              transform: scaled ? `scale(${scaleFactor})` : 'none',
              transformOrigin: 'top left',
              position: scaled ? 'absolute' : 'relative',
              top: 0,
              left: 0,
            }}
            id="official-certificate-canvas"
          >
            {cert?.isSample && (
              <span className={styles.sampleWatermark} aria-hidden="true">
                Sample
              </span>
            )}
            <div className={styles.certFrame}>
              <div className={styles.topMetaRow}>
                <div>
                  <div>An ISO 9001:2015 certified platform</div>
                  <div>MSME ID: UDYAM-UP-39-0075667</div>
                </div>
                <div className={styles.topMetaRight}>NIC Codes: 85499 | 78100</div>
              </div>

              <div className={styles.certBody}>
                <div className={styles.brandLogoBox}>
                  <img src="/images/binary-vidya-icon.png?v=5" alt="Binary Vidya" className={styles.brandLogoImg} />
                  <span className={styles.brandWordmarkText}>Binary Vidya</span>
                </div>

                <h1 className={styles.certMainTitle}>{credentialConfig.mainTitle}</h1>
                <div className={styles.certSubTitle}>{credentialConfig.subTitle}</div>

                <p className={styles.presentationLead}>{credentialConfig.presentation}</p>

                <h2 className={styles.studentName} id="cert-student-name">
                  {cert.studentName}
                </h2>

                <p className={styles.completionLead}>{credentialConfig.completionLead}</p>
                <h3 className={styles.domainName}>{cleanDomain}</h3>

                <p className={styles.appraisalText}>{credentialConfig.appraisal}</p>
              </div>

              <div className={styles.certFooterRow}>
                <div className={styles.footerLeft}>
                  <div className={styles.footerBadges}>
                    <img
                      src="/images/cert-aicte-logo.png"
                      alt="AICTE Approved - All India Council for Technical Education"
                      className={styles.aicteBadge}
                    />
                    <img src="/images/cert-iso-logo.png" alt="ISO 9001:2015 Quality Certified" className={styles.isoBadge} />
                  </div>
                  <dl className={styles.metaList}>
                    <div>
                      <dt>Certificate ID</dt>
                      <dd className={styles.certIdText}>{cert.certificateId}</dd>
                    </div>
                    {issuedOn && (
                      <div>
                        <dt>Issued on</dt>
                        <dd>{issuedOn}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Verify at</dt>
                      <dd className={styles.certVerifyUrl}>
                        {originHost}/certificates/{cert.certificateId}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className={styles.qrCodeSection}>
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="QR code to verify this certificate" className={styles.qrImage} />
                  ) : (
                    <div className={styles.qrPlaceholder} />
                  )}
                  <span className={styles.qrCaption}>Scan to verify</span>
                </div>

                <div className={styles.signatureSection}>
                  <img
                    src="/images/cert-signature.png?v=20261003b"
                    alt="Co-Founder & Academic Director Signature"
                    className={styles.signatureImage}
                  />
                  <div className={styles.signatureRule} />
                  <div className={styles.signatureTitle}>Co-Founder &amp; Academic Director</div>
                  <div className={styles.signatureOrg}>Binary Vidya</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
