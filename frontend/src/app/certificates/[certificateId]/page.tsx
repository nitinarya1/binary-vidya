'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import QRCode from 'qrcode';
import styles from './certificate.module.css';
import {
  Download,
  Share2,
  Check,
  ArrowLeft,
  ShieldCheck,
  Award,
  ExternalLink,
  GraduationCap,
  FileCheck2,
  Scroll,
  FileText,
  Maximize2,
  Minimize2,
} from 'lucide-react';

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
    if (cleaned.endsWith('—') || cleaned.endsWith('-')) {
      cleaned = cleaned.slice(0, -1).trim();
    }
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

  if (loading) {
    return (
      <div className={styles.pageContainer} style={{ justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#1c1917' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              border: '3px solid #ea580c',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
              margin: '0 auto 16px',
            }}
          />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Loading certificate…</h3>
          <p style={{ fontSize: '13px', color: '#78716c' }}>Verifying ID {certificateId}</p>
        </div>
      </div>
    );
  }

  if (errorMsg || !cert) {
    return (
      <div className={styles.pageContainer} style={{ justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: '480px', padding: '40px 24px', background: '#ffffff', borderRadius: '20px', color: '#1c1917', border: '1px solid rgba(28, 25, 23, 0.08)', boxShadow: '0 20px 40px -10px rgba(28, 25, 23, 0.1)' }}>
          <ShieldCheck size={44} color="#ef4444" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 8px' }}>Certificate not found</h2>
          <p style={{ fontSize: '14px', color: '#78716c', lineHeight: 1.6, margin: '0 0 24px' }}>
            {errorMsg || 'We couldn’t find this certificate in our registry.'}
          </p>
          <Link href="/my-learning" className={styles.printBtn}>
            <ArrowLeft size={14} /> Back to My Learning
          </Link>
        </div>
      </div>
    );
  }

  const originHost = typeof window !== 'undefined' ? window.location.host : 'binaryvidya.com';

  return (
    <div className={styles.pageContainer}>
      {/* Top Action Bar */}
      <div className={styles.topActionsBar}>
        <Link href="/my-learning" className={styles.backLink}>
          <ArrowLeft size={13} /> Back to My Learning
        </Link>

        <div className={styles.actionsGroup}>
          <button type="button" onClick={handleCopyLink} className={styles.shareBtn} title="Copy verification link">
            {copied ? <Check size={13} color="#10b981" /> : <Share2 size={13} />}
            {copied ? 'Copied' : 'Copy link'}
          </button>

          <button type="button" onClick={handleShareLinkedIn} className={styles.shareBtn} title="Add to your LinkedIn profile">
            <ExternalLink size={13} /> Add to LinkedIn
          </button>

          {scaleFactor < 1 && (
            <button
              type="button"
              onClick={() => setScaleMode(scaleMode === 'fit' ? 'full' : 'fit')}
              className={styles.shareBtn}
              title={scaleMode === 'fit' ? 'View at 100%' : 'Fit to screen'}
            >
              {scaleMode === 'fit' ? <Maximize2 size={13} /> : <Minimize2 size={13} />}
              <span>{scaleMode === 'fit' ? 'Actual size' : 'Fit to screen'}</span>
            </button>
          )}

          <button type="button" onClick={handlePrint} className={styles.printBtn} id="download-certificate-btn">
            <Download size={13} /> Download PDF
          </button>
        </div>
      </div>

      {/* Credential Type Switcher Tabs */}
      <div className={styles.typeTabsContainer}>
        <button
          type="button"
          onClick={() => setCredentialType('internship')}
          className={`${styles.typeTabBtn} ${credentialType === 'internship' ? styles.typeTabBtnActive : ''}`}
        >
          <GraduationCap size={13} />
          <span>Internship certificate</span>
        </button>

        <button
          type="button"
          onClick={() => setCredentialType('training')}
          className={`${styles.typeTabBtn} ${credentialType === 'training' ? styles.typeTabBtnActive : ''}`}
        >
          <FileCheck2 size={13} />
          <span>Training certificate</span>
        </button>

        <button
          type="button"
          onClick={() => setCredentialType('lor')}
          className={`${styles.typeTabBtn} ${credentialType === 'lor' ? styles.typeTabBtnActive : ''}`}
        >
          <Scroll size={13} />
          <span>Letter of Recommendation (LOR)</span>
        </button>

        <button
          type="button"
          onClick={() => setCredentialType('excellence')}
          className={`${styles.typeTabBtn} ${credentialType === 'excellence' ? styles.typeTabBtnActive : ''}`}
        >
          <Award size={13} />
          <span>Certificate of Excellence</span>
        </button>
      </div>

      {/* THE OFFICIAL PRINTABLE CERTIFICATE */}
      <div className={styles.certificateWrapper}>
        <div
          className={styles.scaleContainer}
          style={{
            width: scaleMode === 'fit' && scaleFactor < 1 ? `${Math.round(1000 * scaleFactor)}px` : '1000px',
            height: scaleMode === 'fit' && scaleFactor < 1 ? `${Math.round(707 * scaleFactor)}px` : '707px',
          }}
        >
          <div
            className={styles.certCard}
            style={{
              transform: scaleMode === 'fit' && scaleFactor < 1 ? `scale(${scaleFactor})` : 'none',
              transformOrigin: 'top left',
              position: scaleMode === 'fit' && scaleFactor < 1 ? 'absolute' : 'relative',
              top: 0,
              left: 0,
            }}
            id="official-certificate-canvas"
          >
          {/* Top-Right Angled Geometric Polygons */}
          <svg className={styles.topRightAccent} viewBox="0 0 260 200" fill="none" preserveAspectRatio="none">
            {/* Deep Royal Blue Main Polygon */}
            <path d="M70 0L260 160V0H70Z" fill="#9a3412" />
            {/* Cyan Accent Polygon */}
            <path d="M0 0L260 200V160L70 0H0Z" fill="#d97706" />
          </svg>

          {/* Bottom-Left Angled Geometric Polygons */}
          <svg className={styles.bottomLeftAccent} viewBox="0 0 260 200" fill="none" preserveAspectRatio="none">
            {/* Deep Royal Blue Main Polygon */}
            <path d="M0 40L190 200H0V40Z" fill="#9a3412" />
            {/* Cyan Accent Polygon */}
            <path d="M0 0L260 200H190L0 40V0Z" fill="#d97706" />
          </svg>

          {/* Background Security Watermark */}
          <div className={styles.watermark}>
            <img src="/images/binary-vidya-icon.png?v=4" alt="Binary Vidya Watermark" className={styles.watermarkImg} />
          </div>

          {/* Top Metadata Header Row */}
          <div className={styles.topMetaRow}>
            <div className={styles.topMetaLeft}>
              <div>AN ISO 9001:2015 CERTIFIED PLATFORM</div>
              <div>MSME ID: UDYAM-UP-39-0075667</div>
            </div>

            <div className={styles.topMetaRight}>
              <div>NIC Codes: 85499 | 78100</div>
            </div>
          </div>

          {/* Center Certificate Content */}
          <div className={styles.certBody}>
            {/* Binary Vidya Emblem with Cap */}
            <div className={styles.brandLogoBox}>
              <img
                src="/images/binary-vidya-icon.png?v=4"
                alt="Binary Vidya"
                className={styles.brandLogoImg}
              />
              <span className={styles.brandWordmarkText}>Binary Vidya</span>
            </div>

            {/* Certificate Type Title */}
            <h1 className={styles.certMainTitle}>{credentialConfig.mainTitle}</h1>
            <div className={styles.certSubTitle}>{credentialConfig.subTitle}</div>

            {/* Presentation Intro */}
            <p className={styles.presentationLead}>{credentialConfig.presentation}</p>

            {/* Recipient Full Name */}
            <h2 className={styles.studentName} id="cert-student-name">
              {cert.studentName}
            </h2>

            {/* Completion Lead */}
            <p className={styles.completionLead}>{credentialConfig.completionLead}</p>

            {/* Domain Title */}
            <h3 className={styles.domainName}>{cleanDomain}</h3>

            {/* Evaluation Appraisal Paragraph */}
            <p className={styles.appraisalText}>{credentialConfig.appraisal}</p>
          </div>

          {/* Bottom Badges, QR Code, and Official Signature */}
          <div className={styles.certFooterRow}>
            {/* Left Accredited Badges: AICTE + ISO */}
            <div className={styles.footerLeftBadges}>
              <img
                src="/images/cert-aicte-logo.png"
                alt="AICTE Approved - All India Council for Technical Education"
                className={styles.aicteBadge}
                title="AICTE Accredited Technical Council"
              />
              <img
                src="/images/cert-iso-logo.png"
                alt="ISO 9001:2015 Quality Certified"
                className={styles.isoBadge}
                title="ISO 9001:2015 Certified"
              />
            </div>

            {/* Center Dynamic Scannable QR Code */}
            <div className={styles.qrCodeSection}>
              <div className={styles.qrFrame} title="Scan with camera to verify authenticity">
                <span className={styles.qrCornerTL} />
                <span className={styles.qrCornerTR} />
                <span className={styles.qrCornerBL} />
                <span className={styles.qrCornerBR} />
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Verify Certificate QR Code" className={styles.qrImage} />
                ) : (
                  <div style={{ width: 62, height: 62, background: '#f5f5f4' }} />
                )}
              </div>
            </div>

            {/* Right: Signature & Title */}
            <div className={styles.signatureSection}>
              <img
                src="/images/cert-signature.png?v=20261003b"
                alt="Co-Founder & Academic Director Signature"
                className={styles.signatureImage}
              />
              <div className={styles.signatureTitle}>Co-Founder &amp; Academic Director</div>
              <div className={styles.signatureOrg}>Binary Vidya</div>
            </div>
          </div>

          {/* Bottom Left Small Verification ID & URL */}
          <div className={styles.bottomMetaDetails}>
            <div>
              Certificate ID: <span className={styles.certIdText}>{cert.certificateId}</span>
            </div>
            <div>
              Verification URL:{' '}
              <span className={styles.certVerifyUrl}>
                {originHost}/certificates/{cert.certificateId}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
