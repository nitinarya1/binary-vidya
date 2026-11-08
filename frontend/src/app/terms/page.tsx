import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage, { COMPANY } from '../../components/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'The rules for using binaryvidya.com, buying courses and programs, live classes, certificates and your Binary Vidya account.',
  alternates: { canonical: 'https://binaryvidya.com/terms' },
  openGraph: {
    title: 'Terms of Use | Binary Vidya',
    description: 'The rules for using Binary Vidya courses, programs and certificates.',
    url: 'https://binaryvidya.com/terms',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      title="Terms of Use"
      updated="9 November 2026"
      summary={`These terms are an agreement between you and ${COMPANY.name} (“Binary Vidya”, “we”). By creating an account, buying a course or using binaryvidya.com, you agree to them.`}
    >
      <section>
        <h2>Your account</h2>
        <ul>
          <li>Give us your real name and contact details. Your certificates are issued in the name on your account.</li>
          <li>Keep your password and OTPs to yourself. You're responsible for what happens on your account.</li>
          <li>One account is for one person. Don't share your login with anyone else.</li>
          <li>If you're under 18, use the site with a parent or guardian's permission.</li>
        </ul>
      </section>

      <section>
        <h2>What you get when you buy</h2>
        <ul>
          <li>
            <strong>Self-paced courses:</strong> access to the recorded lessons for as long as we run the platform,
            and a certificate once you complete the course.
          </li>
          <li>
            <strong>Training & internship programs:</strong> live weekend classes for your batch, recordings of those
            classes, the 2-month internship and the certificates described on the program page, once you meet the
            requirements.
          </li>
        </ul>
        <p>We may update lessons, schedules or mentors to keep the content current.</p>
      </section>

      <section>
        <h2>Prices and payment</h2>
        <p>
          Prices are in Indian rupees and include all taxes unless the page says otherwise. Payments go through
          Razorpay. Coupons and scholarships have their own expiry dates and limits, and only one coupon can be used
          per order. For any refund or cancellation request, please contact our customer care at{' '}
          <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
        </p>
      </section>

      <section>
        <h2>Course content belongs to us</h2>
        <p>
          Videos, notes, code samples and other materials are owned by Binary Vidya or our mentors. You can use them
          for your own learning. You may not download, record, copy, resell or share them, or post them anywhere
          else.
        </p>
        <p>Code you write for your own projects belongs to you.</p>
      </section>

      <section>
        <h2>Certificates</h2>
        <p>
          We issue certificates only to students who complete the requirements. Each one has an ID that anyone can
          check on our <Link href="/verify-certificate">verification page</Link>. We may cancel a certificate if it
          was earned by cheating, or if the payment for it is reversed.
        </p>
        <p>
          The internship is a training internship run by Binary Vidya. We help with job preparation and referrals, but
          we don't promise a job or a particular salary.
        </p>
      </section>

      <section>
        <h2>Behaviour in classes and chats</h2>
        <p>Be respectful to mentors and other students. Don't:</p>
        <ul>
          <li>Harass, abuse or spam anyone in live classes, chats or groups.</li>
          <li>Post anything illegal, hateful or sexual, or anything you don't have the rights to.</li>
          <li>Try to break into, overload or scrape the website.</li>
          <li>Pretend to be someone else, or fake a certificate.</li>
        </ul>
        <p>If you break these rules, we may suspend or close your account.</p>
      </section>

      <section>
        <h2>Limits on our responsibility</h2>
        <p>
          We work hard to keep the site running and the content accurate, but we can't promise it will always be
          available or free of mistakes. As far as the law allows, our total responsibility to you for any claim is
          limited to the amount you paid us for the course or program the claim is about.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>
          We may update these terms. We'll change the date at the top, and email you about big changes. If you keep
          using the site after that, you accept the new terms.
        </p>
      </section>

      <section>
        <h2>Law and disputes</h2>
        <p>
          These terms are governed by the laws of India. Please contact us first so we can try to sort things out.
          If we can't, the courts in Bengaluru, Karnataka will handle the dispute.
        </p>
      </section>
    </LegalPage>
  );
}
