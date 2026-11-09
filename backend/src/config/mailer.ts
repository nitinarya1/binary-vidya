import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { otpEmail, welcomeEmail, teamCredentialsEmail, describeTeam, enrollmentEmail } from './emailTemplates';

// Clean the app password (remove spaces if user copied with spaces)
const getEmailPass = () => (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
const getEmailSender = () => process.env.EMAIL_FROM || 'Binary Vidya <support@binaryvidya.com>';
const getReplyTo = () => 'support@binaryvidya.com';

let sharedTransporter: any = null;

export const getTransporter = () => {
  if (!sharedTransporter) {
    const emailHost = process.env.EMAIL_HOST || (process.env.EMAIL_USER?.includes('@gmail.com') ? 'smtp.gmail.com' : 'smtp-relay.brevo.com');
    const emailPort = Number(process.env.EMAIL_PORT) || (emailHost === 'smtp.gmail.com' ? 465 : 587);
    const isSecure = process.env.EMAIL_SECURE ? process.env.EMAIL_SECURE === 'true' : emailPort === 465;
    sharedTransporter = nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: isSecure,
      pool: true,
      maxConnections: 3,
      maxMessages: Infinity,
      auth: {
        user: process.env.EMAIL_USER,
        pass: getEmailPass(),
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 30000,
    } as any);
    if (sharedTransporter && typeof sharedTransporter.on === 'function') {
      sharedTransporter.on('error', (err: any) => {
        console.error('[Backend Nodemailer Error Handled]:', err?.message || err);
      });
    }
  }
  return sharedTransporter;
};


export function getLogoAttachment() {
  const candidatePaths = [
    path.join(process.cwd(), 'src', 'assets', 'binary-vidya-logo.png'),
    path.resolve(__dirname, '../assets/binary-vidya-logo.png'),
    path.join(process.cwd(), 'backend', 'src', 'assets', 'binary-vidya-logo.png'),
    path.join(process.cwd(), 'frontend', 'public', 'images', 'binary-vidya-logo.png'),
    path.resolve(__dirname, '../../../frontend/public/images/binary-vidya-logo.png'),
    path.resolve(__dirname, '../../frontend/public/images/binary-vidya-logo.png'),
  ];

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return [
        {
          filename: 'binary-vidya-logo.png',
          path: candidate,
          cid: 'binaryvidyalogo',
        },
      ];
    }
  }
  return [];
}
const portalBase = () => (process.env.FRONTEND_URL || 'https://binaryvidya.com').replace(/\/+$/, '');

export const sendOtpEmail = async (
  recipientEmail: string,
  otpCode: string,
  purpose: string = 'Security Verification'
): Promise<boolean> => {
  try {
    const from = getEmailSender();
    const replyTo = getReplyTo();
    const email = otpEmail(otpCode, purpose);

    const info = await getTransporter().sendMail({
      from,
      to: recipientEmail,
      replyTo,
      subject: email.subject,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'Auto-Submitted': 'auto-generated',
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
      },
      text: email.text,
      html: email.html,
    });
    console.log('[Nodemailer Sent OTP]:', info.messageId);
    return true;
  } catch (error) {
    console.error('[Nodemailer Error]:', error);
    return false;
  }
};

export interface WelcomeUserData {
  id: string;
  name: string;
  email: string;
  role?: string;
  phone?: string;
}

export const sendWelcomeEmail = async (user: WelcomeUserData): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    const email = welcomeEmail({
      name: user.name || '',
      email: user.email,
      portalUrl: portalBase(),
      supportEmail: getReplyTo(),
    });

    const info = await getTransporter().sendMail({
      from: getEmailSender(),
      to: user.email,
      replyTo: getReplyTo(),
      subject: email.subject,
      headers: {
        'Auto-Submitted': 'auto-generated',
        'List-Unsubscribe': `<mailto:${getReplyTo()}?subject=unsubscribe>`,
      },
      text: email.text,
      html: email.html,
    });
    console.log(`[Welcome Email Sent] To: ${user.email} | MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error(`[Welcome Email Error] To: ${user.email}:`, error?.message || error);
    return { success: false, error: error?.message || 'Unknown error' };
  }
};

export interface TeamCredentialsData {
  name: string;
  email: string;
  temporaryPassword: string;
  department: string;
  team?: string;
  permissions?: Record<string, boolean>;
  loginUrl?: string;
}

export const sendTeamCredentialsEmail = async (
  data: TeamCredentialsData
): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    const team = describeTeam(data.team || data.department || '');
    const loginUrl = data.loginUrl || (team.isSales ? 'https://binaryvidya.com/sales/login' : `${portalBase()}/login`);
    const email = teamCredentialsEmail({
      name: data.name || '',
      email: data.email,
      temporaryPassword: data.temporaryPassword,
      ...team,
      loginUrl,
      adminEmail: 'aryar0779@gmail.com',
    });

    const info = await getTransporter().sendMail({
      from: getEmailSender(),
      to: data.email,
      replyTo: getReplyTo(),
      subject: email.subject,
      headers: { 'Auto-Submitted': 'auto-generated' },
      text: email.text,
      html: email.html,
    });
    console.log(`[Team Credentials Email Sent] To: ${data.email} | Team: ${team.teamName} | MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error(`[Team Credentials Email Error] To: ${data.email}:`, error?.message || error);
    return { success: false, error: error?.message || 'Unknown error' };
  }
};

export interface EnrollmentSuccessEmailData {
  userName: string;
  userEmail: string;
  courseTitle: string;
  amountPaid: number;
  orderId: string;
  paymentId: string;
  batchName?: string;
  isInternship?: boolean;
}

export const sendEnrollmentSuccessEmail = async (
  data: EnrollmentSuccessEmailData
): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    const email = enrollmentEmail({
      name: data.userName || '',
      courseTitle: data.courseTitle,
      batchName: data.batchName,
      amountPaid: data.amountPaid,
      paymentId: data.paymentId,
      orderId: data.orderId,
      portalUrl: portalBase(),
      supportEmail: getReplyTo(),
    });

    const info = await getTransporter().sendMail({
      from: getEmailSender(),
      to: data.userEmail,
      replyTo: getReplyTo(),
      subject: email.subject,
      headers: { 'Auto-Submitted': 'auto-generated' },
      text: email.text,
      html: email.html,
    });
    console.log(`[Enrollment Email Sent] To: ${data.userEmail} | MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error(`[Enrollment Email Error] To: ${data.userEmail}:`, error?.message || error);
    return { success: false, error: error?.message || 'Unknown error' };
  }
};
