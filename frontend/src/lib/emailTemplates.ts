// Email templates shared by every Binary Vidya mailer.
// A copy of this file lives at backend/src/config/emailTemplates.ts — keep both in sync.
//
// Style notes: these are meant to read like a note from a small team, not a
// marketing blast. Left-aligned text, one accent colour, no badges, banners,
// gradients or ALL-CAPS labels. Everything is table-based with inline styles so
// it holds up in Gmail, Outlook and Apple Mail.

const ORANGE = '#e8590c';
const INK = '#1f1d1b';
const BODY = '#3d3935';
const MUTED = '#7a736d';
const RULE = '#ebe8e4';
const PAGE = '#f4f2ef';
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Courier New', monospace";

const SITE = 'https://binaryvidya.com';
const ICON_URL = `${SITE}/images/binary-vidya-icon-96.png`;
const ADDRESS = 'Binary Vidya, Bengaluru, Karnataka 560001, India';

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const p = (html: string, extra = '') =>
  `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:${BODY};${extra}">${html}</p>`;

const link = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="color:${ORANGE};text-decoration:underline;">${escapeHtml(label)}</a>`;

function button(href: string, label: string): string {
  return `
<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
  <tr>
    <td bgcolor="${ORANGE}" style="border-radius:6px;">
      <a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:11px 20px;font-family:${FONT};font-size:15px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:6px;">${escapeHtml(label)}</a>
    </td>
  </tr>
</table>`;
}

// Simple label/value list with hairlines between rows. Values are pre-escaped html.
function details(rows: Array<[string, string]>): string {
  const body = rows
    .map(
      ([label, value], i) => `
  <tr>
    <td valign="top" style="padding:10px 16px 10px 0;width:140px;font-size:14px;line-height:20px;color:${MUTED};${i ? `border-top:1px solid ${RULE};` : ''}">${escapeHtml(label)}</td>
    <td valign="top" style="padding:10px 0;font-size:14px;line-height:20px;color:${INK};word-break:break-word;${i ? `border-top:1px solid ${RULE};` : ''}">${value}</td>
  </tr>`
    )
    .join('');
  return `
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:4px 0 24px;border-top:1px solid ${RULE};border-bottom:1px solid ${RULE};">${body}
</table>`;
}

const signOff = () =>
  `<p style="margin:24px 0 0;font-size:15px;line-height:24px;color:${BODY};">Thanks,<br />Team Binary Vidya</p>`;

interface LayoutOptions {
  title: string;
  preheader: string;
  content: string;
  footerNote: string;
}

function layout({ title, preheader, content, footerNote }: LayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="color-scheme" content="light only" />
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:${PAGE};font-family:${FONT};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${PAGE};">${escapeHtml(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="${PAGE}" style="background-color:${PAGE};">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;">
        <tr>
          <td style="background-color:#ffffff;border:1px solid ${RULE};border-radius:8px;padding:28px 32px 32px;font-family:${FONT};">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
              <tr>
                <td valign="middle" style="padding-right:10px;">
                  <a href="${SITE}" target="_blank" style="text-decoration:none;"><img src="${ICON_URL}" width="28" height="28" alt="" style="display:block;width:28px;height:28px;border:0;border-radius:6px;" /></a>
                </td>
                <td valign="middle" style="font-size:16px;font-weight:700;color:${INK};letter-spacing:-0.2px;">
                  <a href="${SITE}" target="_blank" style="color:${INK};text-decoration:none;">Binary Vidya</a>
                </td>
              </tr>
            </table>
            ${content}
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px 0;font-family:${FONT};font-size:12px;line-height:18px;color:${MUTED};">
            ${footerNote}<br />
            ${ADDRESS}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

// ---------------------------------------------------------------------------
// One-time code
// ---------------------------------------------------------------------------

export function otpEmail(code: string, purpose: string): RenderedEmail {
  const subject = `${code} is your Binary Vidya code`;
  const spaced = code.length === 6 ? `${code.slice(0, 3)}&nbsp;${code.slice(3)}` : escapeHtml(code);

  const content = `
${p('Here is your one-time code:')}
<div style="margin:4px 0 20px;padding:16px 0;border-top:1px solid ${RULE};border-bottom:1px solid ${RULE};font-family:${MONO};font-size:32px;font-weight:700;letter-spacing:4px;line-height:40px;color:${INK};">${spaced}</div>
${p(`It works once and expires in 10 minutes. You asked for it for: ${escapeHtml(purpose)}.`)}
${p("If this wasn't you, you can ignore this email. Nothing changes unless the code is entered. We will never call or message you asking for it, so please don't share it with anyone.", `color:${MUTED};font-size:14px;line-height:22px;margin-bottom:0;`)}`;

  const text = `Here is your one-time code: ${code}

It works once and expires in 10 minutes. You asked for it for: ${purpose}.

If this wasn't you, you can ignore this email. Nothing changes unless the code is entered. We will never call or message you asking for it, so please don't share it with anyone.

Team Binary Vidya
${ADDRESS}`;

  return {
    subject,
    text,
    html: layout({
      title: subject,
      preheader: `Your code expires in 10 minutes.`,
      content,
      footerNote: 'You got this email because someone entered this address on binaryvidya.com.',
    }),
  };
}

// ---------------------------------------------------------------------------
// Welcome
// ---------------------------------------------------------------------------

export function welcomeEmail(opts: { name: string; email: string; portalUrl: string; supportEmail: string }): RenderedEmail {
  const name = opts.name.trim() || 'there';
  const coursesUrl = `${opts.portalUrl}/courses`;
  const subject = `Welcome to Binary Vidya, ${name}`;

  const content = `
${p(`Hi ${escapeHtml(name)},`)}
${p('Thanks for signing up. Your account is ready to use.')}
${p('The easiest way to get going is to pick one course and watch the first lesson today. Small, regular sessions beat long weekend marathons.')}
${button(coursesUrl, 'Browse courses')}
${p('A few things worth knowing:', 'margin-bottom:8px;')}
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 16px;">
  ${[
    'Your progress saves as you watch, so you can stop and pick up where you left off.',
    'Finish a course and you get a certificate with a code anyone can verify on our site.',
    'Everything you are enrolled in shows up on your dashboard.',
  ]
    .map(
      (line) => `<tr>
    <td valign="top" style="width:18px;padding:0 0 8px;font-size:15px;line-height:24px;color:${MUTED};">&ndash;</td>
    <td valign="top" style="padding:0 0 8px;font-size:15px;line-height:24px;color:${BODY};">${line}</td>
  </tr>`
    )
    .join('\n  ')}
</table>
${p(`Stuck on something or have a question? Just reply to this email, or write to ${link(`mailto:${opts.supportEmail}`, opts.supportEmail)}.`)}
${signOff()}`;

  const text = `Hi ${name},

Thanks for signing up. Your account is ready to use.

The easiest way to get going is to pick one course and watch the first lesson today. Small, regular sessions beat long weekend marathons.

Browse courses: ${coursesUrl}

A few things worth knowing:
- Your progress saves as you watch, so you can stop and pick up where you left off.
- Finish a course and you get a certificate with a code anyone can verify on our site.
- Everything you are enrolled in shows up on your dashboard.

Stuck on something or have a question? Just reply to this email, or write to ${opts.supportEmail}.

Thanks,
Team Binary Vidya

You got this email because an account was created for ${opts.email} on binaryvidya.com.
${ADDRESS}`;

  return {
    subject,
    text,
    html: layout({
      title: subject,
      preheader: 'Your account is ready. Here is how to get started.',
      content,
      footerNote: `You got this email because an account was created for ${escapeHtml(opts.email)} on binaryvidya.com.`,
    }),
  };
}

// ---------------------------------------------------------------------------
// Staff / sales team credentials
// ---------------------------------------------------------------------------

export function describeTeam(raw: string): { teamName: string; roleTitle: string; roleSummary: string; isSales: boolean } {
  const team = (raw || '').trim();
  const lower = team.toLowerCase();
  if (lower.includes('bda')) {
    return {
      teamName: 'BDA',
      roleTitle: 'a Business Development Associate',
      roleSummary: 'You can use the Sales Console to handle learner enquiries, counselling calls and enrollments.',
      isSales: true,
    };
  }
  if (lower.includes('lead')) {
    return {
      teamName: 'Lead Generation',
      roleTitle: 'a Lead Generation Specialist',
      roleSummary: 'You can use the Sales Console to find and reach out to prospective learners.',
      isSales: true,
    };
  }
  if (lower.includes('csm')) {
    return {
      teamName: 'CSM',
      roleTitle: 'a Customer Success Manager',
      roleSummary: 'You can use the Sales Console for senior counselling, closing enrollments and looking after existing learners.',
      isSales: true,
    };
  }
  if (lower.includes('sales')) {
    return {
      teamName: team,
      roleTitle: 'part of the sales team',
      roleSummary: 'You can use the Sales Console to manage admissions and enrollments.',
      isSales: true,
    };
  }
  const name = team || 'Staff';
  return {
    teamName: name,
    roleTitle: `a member of the ${name} department`,
    roleSummary: 'Your account gives you staff access to the Binary Vidya admin tools.',
    isSales: false,
  };
}

export function teamCredentialsEmail(opts: {
  name: string;
  email: string;
  temporaryPassword: string;
  teamName: string;
  roleTitle: string;
  roleSummary: string;
  loginUrl: string;
  isSales: boolean;
  adminEmail: string;
}): RenderedEmail {
  const name = opts.name.trim() || 'there';
  const subject = opts.isSales
    ? `Your Binary Vidya ${opts.teamName} team login`
    : `Your Binary Vidya staff login (${opts.teamName})`;

  const content = `
${p(`Hi ${escapeHtml(name)},`)}
${p(`You've been added to the ${escapeHtml(opts.teamName)} team at Binary Vidya as ${escapeHtml(opts.roleTitle)}. ${escapeHtml(opts.roleSummary)}`)}
${p('Here are your sign-in details:', 'margin-bottom:8px;')}
${details([
  ['Sign-in page', link(opts.loginUrl, opts.loginUrl.replace(/^https?:\/\//, ''))],
  ['Email', escapeHtml(opts.email)],
  ['Temporary password', `<span style="font-family:${MONO};font-size:15px;color:${INK};">${escapeHtml(opts.temporaryPassword)}</span>`],
])}
${button(opts.loginUrl, opts.isSales ? 'Open the Sales Console' : 'Sign in')}
${p("The first time you sign in, you'll be asked to set your own password. Please do that straight away, and don't forward this email.")}
${p(`Questions about your access? Write to ${link(`mailto:${opts.adminEmail}`, opts.adminEmail)}.`)}
${signOff()}`;

  const text = `Hi ${name},

You've been added to the ${opts.teamName} team at Binary Vidya as ${opts.roleTitle}. ${opts.roleSummary}

Here are your sign-in details:
Sign-in page: ${opts.loginUrl}
Email: ${opts.email}
Temporary password: ${opts.temporaryPassword}

The first time you sign in, you'll be asked to set your own password. Please do that straight away, and don't forward this email.

Questions about your access? Write to ${opts.adminEmail}.

Thanks,
Team Binary Vidya
${ADDRESS}`;

  return {
    subject,
    text,
    html: layout({
      title: subject,
      preheader: 'Your sign-in details are inside. Change your password when you first log in.',
      content,
      footerNote: `You got this email because a team account was created for ${escapeHtml(opts.email)} on Binary Vidya.`,
    }),
  };
}

// ---------------------------------------------------------------------------
// Enrollment / payment receipt
// ---------------------------------------------------------------------------

export function enrollmentEmail(opts: {
  name: string;
  courseTitle: string;
  batchName?: string;
  amountPaid: number;
  paymentId: string;
  orderId: string;
  portalUrl: string;
  supportEmail: string;
}): RenderedEmail {
  const name = opts.name.trim() || 'there';
  const myLearningUrl = `${opts.portalUrl}/my-learning`;
  const amount = `₹${Number(opts.amountPaid || 0).toLocaleString('en-IN')}`;
  const subject = `You're enrolled in ${opts.courseTitle}`;

  const rows: Array<[string, string]> = [['Course', escapeHtml(opts.courseTitle)]];
  if (opts.batchName) rows.push(['Batch', escapeHtml(opts.batchName)]);
  rows.push(
    ['Amount paid', escapeHtml(amount)],
    ['Payment ID', `<span style="font-family:${MONO};font-size:13px;">${escapeHtml(opts.paymentId)}</span>`],
    ['Order ID', `<span style="font-family:${MONO};font-size:13px;">${escapeHtml(opts.orderId)}</span>`]
  );

  const content = `
${p(`Hi ${escapeHtml(name)},`)}
${p(`We've received your payment and you're now enrolled in <strong style="color:${INK};">${escapeHtml(opts.courseTitle)}</strong>.`)}
${details(rows)}
${p('Lessons, live session links and project files for this course will all appear in My Learning.')}
${button(myLearningUrl, 'Go to My Learning')}
${p(`Keep this email as your receipt. If anything about the payment looks wrong, reply here or write to ${link(`mailto:${opts.supportEmail}`, opts.supportEmail)} and we'll sort it out.`)}
${signOff()}`;

  const text = `Hi ${name},

We've received your payment and you're now enrolled in ${opts.courseTitle}.

Course: ${opts.courseTitle}${opts.batchName ? `\nBatch: ${opts.batchName}` : ''}
Amount paid: ${amount}
Payment ID: ${opts.paymentId}
Order ID: ${opts.orderId}

Lessons, live session links and project files for this course will all appear in My Learning:
${myLearningUrl}

Keep this email as your receipt. If anything about the payment looks wrong, reply here or write to ${opts.supportEmail} and we'll sort it out.

Thanks,
Team Binary Vidya
${ADDRESS}`;

  return {
    subject,
    text,
    html: layout({
      title: subject,
      preheader: `Payment of ${amount} received. Your course is ready in My Learning.`,
      content,
      footerNote: `You got this email because you enrolled in ${escapeHtml(opts.courseTitle)} on binaryvidya.com.`,
    }),
  };
}
