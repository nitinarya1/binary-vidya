import type { Metadata } from 'next';
import LegalPage, { COMPANY } from '../../components/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'What personal information Binary Vidya collects, why we need it, who we share it with and how you can see, change or delete it.',
  alternates: { canonical: 'https://binaryvidya.com/privacy-policy' },
  openGraph: {
    title: 'Privacy Policy | Binary Vidya',
    description: 'How Binary Vidya collects, uses and protects your personal information.',
    url: 'https://binaryvidya.com/privacy-policy',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      path="/privacy-policy"
      title="Privacy Policy"
      updated="9 November 2026"
      summary={`${COMPANY.name} (“Binary Vidya”, “we”) runs binaryvidya.com. This page explains what we collect about you, why, and what you can do about it. We follow India's Digital Personal Data Protection Act, 2023.`}
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account details:</strong> your name, email address, mobile number and password (stored only in
            scrambled, hashed form). If you sign in with Google, we receive your name, email and profile picture from
            Google.
          </li>
          <li>
            <strong>Counselling and enquiry forms:</strong> your college, degree, branch, year of study and the topics
            you're interested in.
          </li>
          <li>
            <strong>Job applications:</strong> your name, contact details, the resume or portfolio link you send us and
            any notes you add.
          </li>
          <li>
            <strong>Learning activity:</strong> the courses you enroll in, which lessons you've watched, your progress,
            live class chat messages and the certificates we issue to you.
          </li>
          <li>
            <strong>Payments:</strong> the amount, coupon used, and Razorpay order and payment IDs. Razorpay handles
            the payment itself. We never see or store your card number, UPI PIN or banking password.
          </li>
          <li>
            <strong>Technical data:</strong> your IP address, browser and device type, kept in our server logs for
            security and to stop abuse.
          </li>
        </ul>
      </section>

      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To create your account, sign you in and send one-time passwords (OTPs).</li>
          <li>To give you access to the courses and programs you paid for, and track your progress.</li>
          <li>To issue certificates and let employers check them on our verification page.</li>
          <li>To take payments, send receipts and handle refunds.</li>
          <li>
            To call or message you about counselling or a program you asked about. You can ask us to stop at any time.
          </li>
          <li>To keep the site secure and meet our legal and tax obligations.</li>
        </ul>
        <p>We don't sell your personal information to anyone.</p>
      </section>

      <section>
        <h2>Certificates are public</h2>
        <p>
          Anyone with a certificate ID can open its verification page. That page shows your name, the course or
          program, and the issue date. This is how employers confirm a certificate is real. It doesn't show your email
          or phone number.
        </p>
      </section>

      <section>
        <h2>Who we share it with</h2>
        <p>We share only what each service needs to do its job:</p>
        <ul>
          <li><strong>Razorpay</strong>, to process payments and refunds.</li>
          <li><strong>Google</strong>, if you choose to sign in with Google, and for sending emails.</li>
          <li><strong>MongoDB Atlas</strong>, which hosts our database.</li>
          <li><strong>Cloudinary</strong>, which stores images and videos uploaded to the site.</li>
          <li><strong>Cloudflare and Oracle Cloud</strong>, which host and protect the website.</li>
          <li>Government or law enforcement bodies, only when the law requires it.</li>
        </ul>
      </section>

      <section>
        <h2>Cookies and browser storage</h2>
        <p>
          We use a sign-in cookie to keep you logged in, and your browser's local storage to remember settings such as
          light or dark mode. We don't use advertising cookies.
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          We keep your account information while your account is open. Payment records are kept for 8 years because
          Indian tax law requires it. Certificate records are kept so they can still be verified later. Counselling
          enquiries we don't follow up on are deleted after 2 years.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>You can ask us to:</p>
        <ul>
          <li>Show you the personal information we hold about you.</li>
          <li>Correct anything that's wrong. You can also edit most details yourself on your profile page.</li>
          <li>Delete your account and personal information, apart from records the law makes us keep.</li>
          <li>Stop calling or messaging you about our programs.</li>
        </ul>
        <p>
          Email <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> with “Privacy request” in the subject. We'll
          reply within 30 days. If you're not happy with our answer, you can complain to the Data Protection Board of
          India.
        </p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Passwords are hashed, the site uses HTTPS, and only staff who need your information can see it. No system is
          perfectly secure, so if we ever learn of a breach that affects you, we'll tell you and the authorities as
          the law requires.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          Our programs are meant for college students and working people. If you're under 18, please use the site
          with a parent or guardian's permission.
        </p>
      </section>

      <section>
        <h2>Changes to this policy</h2>
        <p>
          If we change this policy, we'll update the date at the top. For big changes, we'll also email you.
        </p>
      </section>
    </LegalPage>
  );
}
