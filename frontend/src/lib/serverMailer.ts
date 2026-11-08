import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

const EMAIL_USER = process.env.EMAIL_USER || 'binaryvidyaadmin@gmail.com';
const EMAIL_PASS = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
const EMAIL_HOST = process.env.EMAIL_HOST || (EMAIL_USER.includes('@gmail.com') ? 'smtp.gmail.com' : 'smtp-relay.brevo.com');
const EMAIL_PORT = Number(process.env.EMAIL_PORT) || (EMAIL_HOST === 'smtp.gmail.com' ? 465 : 587);
const EMAIL_SECURE = process.env.EMAIL_SECURE ? process.env.EMAIL_SECURE === 'true' : EMAIL_PORT === 465;

let transporterInstance: any = null;

function getTransporter() {
  if (!transporterInstance) {
    transporterInstance = nodemailer.createTransport({
      host: EMAIL_HOST,
      port: EMAIL_PORT,
      secure: EMAIL_SECURE,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
    });
  }
  return transporterInstance;
}

export function getLogoAttachment() {
  const candidatePaths = [
    path.join(process.cwd(), 'public', 'images', 'binary-vidya-logo.png'),
    path.join(process.cwd(), 'frontend', 'public', 'images', 'binary-vidya-logo.png'),
    path.resolve(__dirname, '../../public/images/binary-vidya-logo.png'),
    path.resolve(__dirname, '../../../public/images/binary-vidya-logo.png'),
    path.resolve(__dirname, '../assets/binary-vidya-logo.png'),
    path.join(process.cwd(), 'backend', 'src', 'assets', 'binary-vidya-logo.png'),
    path.join(process.cwd(), 'src', 'assets', 'binary-vidya-logo.png'),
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

export const sendOtpEmail = async (
  recipientEmail: string,
  otpCode: string,
  purpose: string = 'Security Verification'
): Promise<boolean> => {
  try {
    const mailClient = getTransporter();
    const digitCount = otpCode.length;

    const fromAddress = process.env.EMAIL_FROM || `"Binary Vidya" <${EMAIL_USER}>`;
    const replyToAddress = process.env.EMAIL_REPLY_TO || (fromAddress.includes('<') ? fromAddress.match(/<([^>]+)>/)?.[1] : EMAIL_USER) || EMAIL_USER;

    const mailOptions = {
      from: fromAddress,
      to: recipientEmail,
      replyTo: replyToAddress,
      subject: `${otpCode} is your Binary Vidya verification code`,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'Priority': 'urgent',
        'Auto-Submitted': 'auto-generated',
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
      },
      text: `Your Binary Vidya verification code is: ${otpCode}\n\nThis verification code was requested for: ${purpose}.\nThis code will expire in 10 minutes.\nEnter this ${digitCount}-digit code on your verification screen to proceed.\n\nDo not share this code with anyone. Binary Vidya security staff will never ask for your verification code.\n\nIf you did not request this code, you can safely ignore this email.\n\nBinary Vidya Security Team\nBengaluru, Karnataka, India - 560001\nhttps://binaryvidya.com`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${otpCode} is your Binary Vidya verification code</title>
        </head>
        <body style="margin: 0; padding: 28px 12px; background-color: #f5f5f4; font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; color: #1c1917;">
          <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; border: 1px solid #d6d3d1; overflow: hidden; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.04);">
            
            <!-- Clean Header -->
            <tr>
              <td align="center" style="background-color: #ffffff; padding: 26px 24px 18px; text-align: center; border-bottom: 1px solid #f5f5f4;">
                <div style="font-size: 20px; font-weight: 800; color: #7c2d12; letter-spacing: -0.4px; text-transform: uppercase;">
                  Binary Vidya
                </div>
                <div style="font-size: 11px; font-weight: 600; color: #78716c; letter-spacing: 0.8px; margin-top: 3px; text-transform: uppercase;">
                  Verification Service
                </div>
              </td>
            </tr>

            <!-- Sub-Header -->
            <tr>
              <td style="background-color: #7c2d12; padding: 10px 24px; text-align: center;">
                <div style="font-size: 11px; font-weight: 700; color: #ffffff; letter-spacing: 1px; text-transform: uppercase;">
                  Official Security Verification
                </div>
              </td>
            </tr>

            <!-- Main Body -->
            <tr>
              <td style="padding: 32px 28px 24px; text-align: center;">
                <div style="display: inline-block; padding: 4px 12px; background-color: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; border-radius: 99px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">
                  One-Time Passcode
                </div>
                
                <h1 style="font-size: 20px; font-weight: 700; color: #1c1917; margin: 0 0 10px 0;">
                  Authorization Code
                </h1>
                
                <p style="font-size: 14px; line-height: 1.6; color: #57534e; margin: 0 0 20px 0;">
                  Use the verification code below to authorize your sign-in for <strong>${purpose}</strong>:
                </p>

                <!-- Copyable OTP Box -->
                <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 20px 0;">
                  <tr>
                    <td align="center" style="background-color: #fafaf9; border: 2px dashed #ea580c; border-radius: 10px; padding: 20px 16px;">
                      
                      <div style="font-family: 'SF Mono', Consolas, 'Courier New', monospace; font-size: 38px; font-weight: 800; letter-spacing: 8px; color: #9a3412; text-align: center; user-select: all; -webkit-user-select: all; padding-left: 8px;">
                        ${otpCode}
                      </div>

                      <div style="font-size: 11px; color: #78716c; margin-top: 10px;">
                        Valid for 10 minutes
                      </div>
                    </td>
                  </tr>
                </table>

                <p style="font-size: 13px; line-height: 1.6; color: #44403c; margin: 0 0 12px 0;">
                  Enter this ${digitCount}-digit code on the sign-in screen to proceed.
                </p>

                <p style="font-size: 12px; line-height: 1.5; color: #a8a29e; margin: 0;">
                  If you did not initiate this request, you can safely disregard this email. Never share your verification code with anyone.
                </p>
              </td>
            </tr>

            <!-- Clean Anti-Spam CAN-SPAM Compliant Footer -->
            <tr>
              <td style="background-color: #fafaf9; padding: 16px 24px; border-top: 1px solid #e7e5e4; font-size: 11px; color: #78716c; text-align: center; line-height: 1.5;">
                Sent securely by <strong>Binary Vidya</strong> &bull; Bengaluru, Karnataka, India - 560001<br />
                You received this transactional security code for verification on <a href="https://binaryvidya.com" style="color: #ea580c; text-decoration: underline;">Binary Vidya</a>.<br />
                &copy; ${new Date().getFullYear()} Binary Vidya. All rights reserved.
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const info = await mailClient.sendMail(mailOptions);
    console.log('[Nodemailer Sent OTP]:', info.messageId);
    return true;
  } catch (error) {
    console.error('[Nodemailer Error]:', error);
    return false;
  }
};

export interface WelcomeUserData {
  id: string;
  name?: string;
  email: string;
  role?: string;
  phone?: string;
}

export const sendWelcomeEmail = async (user: WelcomeUserData): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    const mailClient = getTransporter();
    const displayName = user.name?.trim() || 'Learner';
    const portalUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com';
    const coursesUrl = `${portalUrl}/courses`;
    const attachments = getLogoAttachment();

    // Spam-proof plain text alternative matching HTML
    const plainText = `Hello ${displayName},

Welcome to Binary Vidya! We are delighted to have you join our learning community.

At Binary Vidya, our mission is to provide practical, high-quality tech education designed to build real-world skills. Whether you are stepping into web development, exploring advanced system architecture, or building hands-on projects, we are here to support your growth.

Here is what you can look forward to:
- Curated, industry-aligned course curriculums.
- Seamless video learning with our interactive in-website video player.
- Official course completion certificates with unique verification codes.
- Progress tracking and dedicated student dashboard.

Ready to begin?
Visit our course catalog: ${coursesUrl}

If you have any questions or need any assistance, reply directly to this email or contact us at ${EMAIL_USER}.

Wishing you a rewarding and inspiring learning journey ahead!

Warm regards,
The Binary Vidya Team
${portalUrl}

---
You received this email because an account was created on Binary Vidya for ${user.email}.
© ${new Date().getFullYear()} Binary Vidya. All rights reserved.`;

    // Deliverability-optimized HTML with high text-to-image ratio and clean inline styling
    const htmlContent = `
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Binary Vidya</title>
</head>
<body style="margin: 0; padding: 24px 0; background-color: #fafaf9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #292524; -webkit-font-smoothing: antialiased; line-height: 1.6;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; border: 1px solid #e7e5e4; overflow: hidden; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);">
    <!-- Clean White Brand Header (Zero Top Image) -->
    <tr>
      <td align="center" style="background-color: #ffffff; padding: 26px 24px 20px; text-align: center; border-bottom: 2px solid #fff7ed;">
        <a href="${portalUrl}" target="_blank" style="display: inline-block; text-decoration: none;">
          <div style="font-size: 22px; font-weight: 800; color: #9a3412; letter-spacing: -0.3px; text-transform: uppercase;">
            Binary Vidya
          </div>
        </a>
      </td>
    </tr>

    <!-- Royal Blue Accent Sub-Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #9a3412 0%, #ea580c 100%); padding: 10px 24px; text-align: center;">
        <div style="font-size: 11px; font-weight: 800; color: #ffffff; letter-spacing: 1.2px; text-transform: uppercase;">
          Student Learning &amp; Tech Community Portal
        </div>
      </td>
    </tr>

    <!-- Main Welcome Message -->
    <tr>
      <td style="padding: 36px 36px 28px;">
        <h1 style="font-size: 22px; font-weight: 700; color: #1c1917; margin: 0 0 16px 0; letter-spacing: -0.3px;">
          Welcome to Binary Vidya, ${displayName}
        </h1>
        
        <p style="font-size: 15px; line-height: 1.65; color: #44403c; margin: 0 0 16px 0;">
          We are delighted to welcome you to our learning community. Whether you are embarking on your programming journey, sharpening your full-stack engineering skills, or aiming for verified tech credentials, you have taken a meaningful step forward.
        </p>

        <p style="font-size: 15px; line-height: 1.65; color: #44403c; margin: 0 0 24px 0;">
          Our platform is designed to provide hands-on, practical education with interactive curriculums, seamless video learning, and recognized certificates that validate your dedication.
        </p>

        <!-- Highlights Card -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafaf9; border: 1px solid #e7e5e4; border-radius: 10px; margin: 0 0 28px 0;">
          <tr>
            <td style="padding: 20px 22px;">
              <div style="font-size: 13px; font-weight: 700; color: #7c2d12; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">
                What You Can Explore
              </div>
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="padding: 5px 0; font-size: 14px; color: #44403c; line-height: 1.5;">
                    <span style="color: #ea580c; font-weight: bold; margin-right: 6px;">&#8226;</span>
                    <strong>Industry-Ready Curriculums:</strong> Master modern development frameworks and core concepts.
                  </td>
                </tr>
                <tr>
                  <td style="padding: 5px 0; font-size: 14px; color: #44403c; line-height: 1.5;">
                    <span style="color: #ea580c; font-weight: bold; margin-right: 6px;">&#8226;</span>
                    <strong>Interactive Video Player:</strong> Full-featured in-browser player with playback speed and quality controls.
                  </td>
                </tr>
                <tr>
                  <td style="padding: 5px 0; font-size: 14px; color: #44403c; line-height: 1.5;">
                    <span style="color: #ea580c; font-weight: bold; margin-right: 6px;">&#8226;</span>
                    <strong>Verified Certificates:</strong> Earn authentic completion certificates upon completing course video lectures.
                  </td>
                </tr>
                <tr>
                  <td style="padding: 5px 0; font-size: 14px; color: #44403c; line-height: 1.5;">
                    <span style="color: #ea580c; font-weight: bold; margin-right: 6px;">&#8226;</span>
                    <strong>Personalized Dashboard:</strong> Track your enrollments and learning progress anytime.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Primary Action CTA Button -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 28px 0;">
          <tr>
            <td align="center">
              <table border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="background-color: #ea580c; border-radius: 8px;">
                    <a href="${coursesUrl}" target="_blank" style="display: inline-block; padding: 13px 30px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 8px;">
                      Start Learning Now &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <p style="font-size: 14px; line-height: 1.6; color: #57534e; margin: 0 0 12px 0;">
          Have questions or need guidance getting started? Feel free to reply directly to this email or reach out to our team at <a href="mailto:${EMAIL_USER}" style="color: #ea580c; text-decoration: underline;">${EMAIL_USER}</a>.
        </p>

        <p style="font-size: 14px; line-height: 1.6; color: #44403c; margin: 20px 0 0 0;">
          Warm regards,<br />
          <strong>The Binary Vidya Team</strong>
        </p>
      </td>
    </tr>

    <!-- CAN-SPAM Compliant Anti-Spam Footer with Smallest Logo -->
    <tr>
      <td align="center" style="background-color: #fafaf9; padding: 20px 24px; border-top: 1px solid #e7e5e4; font-size: 11px; color: #78716c; text-align: center; line-height: 1.6;">
        <div style="margin-bottom: 12px;">
          <a href="${portalUrl}" target="_blank" style="display: inline-block; text-decoration: none;">
            <img 
              src="https://binaryvidya.com/images/binary-vidya-logo.png?v=5" 
              alt="Binary Vidya" 
              width="70" 
              style="display: block; width: 70px; max-width: 70px; height: auto; margin: 0 auto; opacity: 0.85; border: 0; outline: none; text-decoration: none;" 
            />
          </a>
        </div>
        You received this email because an account was registered for <strong>${user.email}</strong> on <a href="${portalUrl}" style="color: #ea580c; text-decoration: underline;">Binary Vidya</a>.<br />
        Sent from Binary Vidya &bull; Bengaluru, Karnataka, India<br />
        &copy; ${new Date().getFullYear()} Binary Vidya. All rights reserved.
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const mailOptions = {
      from: `"Binary Vidya" <${EMAIL_USER}>`,
      to: user.email,
      replyTo: EMAIL_USER,
      subject: `Welcome to Binary Vidya, ${displayName}`,
      headers: {
        'X-Priority': '3',
        'Importance': 'normal',
        'Auto-Submitted': 'auto-generated',
        'List-Unsubscribe': `<mailto:${EMAIL_USER}?subject=unsubscribe>`,
      },
      text: plainText,
      html: htmlContent,
    };

    const info = await mailClient.sendMail(mailOptions);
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
    const mailClient = getTransporter();
    const displayName = data.name?.trim() || 'Team Member';

    // Extract exact team selected by admin (BDA, Lead Generation, or CSM)
    const rawTeam = (data.team || data.department || '').trim();
    const lower = rawTeam.toLowerCase();
    const isBDA = rawTeam.toUpperCase() === 'BDA' || lower.includes('bda');
    const isLeadGen = lower.includes('lead');
    const isCSM = rawTeam.toUpperCase() === 'CSM' || lower.includes('csm');
    const isSales = isBDA || isLeadGen || isCSM || lower.includes('sales');

    let teamName = rawTeam;
    let teamRoleTitle = rawTeam;
    let teamBadge = `${rawTeam} Team`;
    let roleExplanation = '';

    if (isBDA) {
      teamName = 'BDA';
      teamRoleTitle = 'Business Development Associate (BDA)';
      teamBadge = 'BDA Sales Team';
      roleExplanation = 'You have been selected and added to the Binary Vidya Business Development Associate (BDA) team. You are authorized to access the Sales Console to manage learner inquiries, counseling calls, admissions, and course enrollments.';
    } else if (isLeadGen) {
      teamName = 'Lead Generation';
      teamRoleTitle = 'Lead Generation Specialist';
      teamBadge = 'Lead Generation Team';
      roleExplanation = 'You have been selected and added to the Binary Vidya Lead Generation team. You are authorized to access the Sales Console to prospect, conduct outbound outreach, and source prospective learners.';
    } else if (isCSM) {
      teamName = 'CSM';
      teamRoleTitle = 'Customer Success Manager (CSM) - Senior Sales';
      teamBadge = 'CSM Team (Senior Sales)';
      roleExplanation = 'You have been selected and added to the Binary Vidya Customer Success Manager (CSM) senior sales team. You are authorized to manage senior counseling, high-ticket closures, and learner relationship management.';
    } else if (isSales) {
      teamName = rawTeam || 'Sales';
      teamRoleTitle = `${teamName} Sales Specialist`;
      teamBadge = `${teamName} Team`;
      roleExplanation = `You have been selected and added to the Binary Vidya ${teamName} sales team. You are authorized to access the Sales Console to manage learner admissions and enrollments.`;
    } else {
      teamName = rawTeam || 'Staff';
      teamRoleTitle = `${teamName} Department`;
      teamBadge = `${teamName} Team`;
      roleExplanation = `You have been granted administrative staff access to the Binary Vidya platform in the ${teamName} department.`;
    }

    const portalBase = (process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com').replace(/\/+$/, '');
    const salesLoginUrl = 'https://binaryvidya.com/sales/login';
    const defaultUrl = isSales ? salesLoginUrl : `${portalBase}/login`;
    const portalUrl = data.loginUrl || defaultUrl;

    // Spam-proof subject line: No emojis, no special symbols, includes company and exact selected team
    const subject = isSales
      ? `Welcome to Binary Vidya - ${teamName} Team Access Details`
      : `Binary Vidya Staff Account - ${teamName} Login Credentials`;

    const welcomeHeading = `Welcome to the ${teamName} Team, ${displayName}`;

    const plainText = `Hello ${displayName},

Welcome to the ${teamName} Team at Binary Vidya!

${roleExplanation}

Here are your team login credentials:
- Assigned Team: ${teamRoleTitle}
- Login Portal: ${portalUrl}
- Login Email: ${data.email}
- Temporary Password: ${data.temporaryPassword}

Direct Login Link:
${portalUrl}

First-Time Sign-in Instructions:
Log in to the portal using your email and temporary password above. On your first sign-in, you will be prompted to create your own secure permanent password before entering the CRM Dashboard.

If you have any questions or require assistance, please contact your Super Administrator at aryar0779@gmail.com.

Warm regards,
Binary Vidya Team
Bengaluru, Karnataka, India - 560001
${portalBase}`;

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 28px 12px; background-color: #f5f5f4; font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; color: #1c1917;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; border: 1px solid #d6d3d1; overflow: hidden; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.04);">
    
    <!-- Clean Minimalist Header -->
    <tr>
      <td style="padding: 24px 28px 20px; border-bottom: 1px solid #f5f5f4; background-color: #ffffff;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            <td>
              <div style="font-size: 20px; font-weight: 800; color: #7c2d12; letter-spacing: -0.4px; text-transform: uppercase;">
                Binary Vidya
              </div>
            </td>
            <td align="right">
              <span style="display: inline-block; background-color: #fff7ed; color: #ea580c; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 6px; letter-spacing: 0.5px; border: 1px solid #fed7aa;">
                ${teamBadge}
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Main Content Area -->
    <tr>
      <td style="padding: 30px 28px 24px;">
        <h1 style="font-size: 21px; font-weight: 700; color: #1c1917; margin: 0 0 12px 0; line-height: 1.35;">
          ${welcomeHeading}
        </h1>

        <p style="font-size: 14px; line-height: 1.6; color: #57534e; margin: 0 0 22px 0;">
          ${roleExplanation}
        </p>

        <!-- Credentials Box -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafaf9; border: 1px solid #e7e5e4; border-radius: 10px; margin-bottom: 22px;">
          <tr>
            <td style="padding: 20px 22px;">
              <div style="font-size: 12px; font-weight: 700; color: #7c2d12; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 14px;">
                Your Login Credentials
              </div>
              
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 13px;">
                <tr>
                  <td style="padding: 7px 0; color: #78716c; width: 130px;">Assigned Team:</td>
                  <td style="padding: 7px 0; font-weight: 700; color: #059669;">
                    ${teamRoleTitle}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; color: #78716c; border-top: 1px solid #f5f5f4;">Login Portal:</td>
                  <td style="padding: 7px 0; font-weight: 600; border-top: 1px solid #f5f5f4;">
                    <a href="${portalUrl}" target="_blank" style="color: #ea580c; text-decoration: underline;">
                      ${portalUrl}
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; color: #78716c; border-top: 1px solid #f5f5f4;">Login Email:</td>
                  <td style="padding: 7px 0; font-weight: 700; color: #1c1917; border-top: 1px solid #f5f5f4;">
                    ${data.email}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; color: #78716c; border-top: 1px solid #f5f5f4;">Password:</td>
                  <td style="padding: 7px 0; border-top: 1px solid #f5f5f4;">
                    <span style="font-family: 'SF Mono', Consolas, 'Courier New', monospace; font-size: 14px; font-weight: 700; color: #9a3412; background: #ffedd5; padding: 3px 8px; border-radius: 5px; border: 1px solid #fed7aa;">
                      ${data.temporaryPassword}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Direct Login Button CTA -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 22px;">
          <tr>
            <td align="center">
              <a href="${portalUrl}" target="_blank" style="display: inline-block; background-color: #ea580c; color: #ffffff; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 700; text-decoration: none; box-shadow: 0 2px 6px rgba(234,88,12,0.2);">
                Log In to Sales Console &rarr;
              </a>
            </td>
          </tr>
        </table>

        <!-- First-Time Sign-in Note -->
        <div style="background-color: #fff7ed; border-left: 3px solid #ea580c; padding: 12px 14px; border-radius: 6px; margin-bottom: 18px;">
          <p style="margin: 0; font-size: 12px; color: #9a3412; line-height: 1.5;">
            <strong>First-Time Sign-In:</strong> Log in using your email and temporary password above. On your first sign-in, you will be prompted to create your own secure permanent password before accessing the CRM Dashboard.
          </p>
        </div>

        <p style="font-size: 12px; line-height: 1.5; color: #78716c; margin: 0;">
          If you have questions or need assistance, please contact your Super Administrator at <a href="mailto:aryar0779@gmail.com" style="color: #ea580c; text-decoration: underline;">aryar0779@gmail.com</a>.
        </p>
      </td>
    </tr>

    <!-- Footer with Smallest Logo -->
    <tr>
      <td align="center" style="background-color: #fafaf9; padding: 18px 24px; border-top: 1px solid #e7e5e4; font-size: 11px; color: #78716c; text-align: center; line-height: 1.6;">
        <div style="margin-bottom: 10px;">
          <a href="${portalUrl}" target="_blank" style="display: inline-block; text-decoration: none;">
            <img 
              src="https://binaryvidya.com/images/binary-vidya-logo.png?v=5" 
              alt="Binary Vidya" 
              width="65" 
              style="display: block; width: 65px; max-width: 65px; height: auto; margin: 0 auto; opacity: 0.85; border: 0; outline: none;" 
            />
          </a>
        </div>
        Sent securely by <strong>Binary Vidya</strong> &bull; Bengaluru, Karnataka, India - 560001<br />
        You received this email because an authorized team account was registered for <strong>${data.email}</strong> on Binary Vidya.<br />
        &copy; ${new Date().getFullYear()} Binary Vidya. All rights reserved.
      </td>
    </tr>
  </table>
</body>
</html>`;

    const mailOptions = {
      from: `"Binary Vidya" <${EMAIL_USER}>`,
      to: data.email,
      replyTo: EMAIL_USER,
      subject,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'Priority': 'urgent',
        'Auto-Submitted': 'auto-generated',
      },
      text: plainText,
      html: htmlContent,
    };

    const info = await mailClient.sendMail(mailOptions);
    console.log(`[Team Credentials Email Sent] To: ${data.email} | Team: ${teamName} | MessageId: ${info.messageId}`);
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
    const mailClient = getTransporter();
    const displayName = data.userName?.trim() || 'Learner';
    const portalUrl = 'https://binaryvidya.com';
    const myLearningUrl = `${portalUrl}/my-learning`;

    const plainText = `Hello ${displayName},

Congratulations! Your enrollment in ${data.courseTitle} has been confirmed.

Order Summary:
- Program: ${data.courseTitle}
- Batch: ${data.batchName || 'Cohort 2026'}
- Amount Paid: ₹${data.amountPaid?.toLocaleString('en-IN') || 0}
- Payment ID: ${data.paymentId}
- Order ID: ${data.orderId}

Access Your Portal:
You can now access your course materials, video lectures, and live cohort dashboard directly from My Learning:
${myLearningUrl}

If you need any assistance, feel free to reply directly to this email or reach us at ${EMAIL_USER}.

Best regards,
Binary Vidya Team
${portalUrl}`;

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Enrollment Confirmed: ${data.courseTitle}</title>
</head>
<body style="margin: 0; padding: 28px 12px; background-color: #fafaf9; font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif; color: #1c1917;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border-radius: 14px; border: 1px solid #e7e5e4; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);">
    
    <!-- Header -->
    <tr>
      <td style="padding: 24px 28px 20px; border-bottom: 1px solid #f5f5f4; background-color: #ffffff;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            <td>
              <div style="font-size: 20px; font-weight: 800; color: #7c2d12; letter-spacing: -0.4px; text-transform: uppercase;">
                Binary <span style="color: #ea580c;">Vidya</span>
              </div>
            </td>
            <td align="right">
              <span style="display: inline-block; background-color: #f0fdf4; color: #16a34a; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 6px; letter-spacing: 0.5px; border: 1px solid #bbf7d0;">
                ✓ Payment Verified
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Body Content -->
    <tr>
      <td style="padding: 30px 28px 24px;">
        <div style="font-size: 12px; font-weight: 800; color: #ea580c; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
          Official Enrollment Confirmation
        </div>
        
        <h1 style="font-size: 22px; font-weight: 800; color: #1c1917; margin: 0 0 12px 0; line-height: 1.3;">
          Welcome to the Cohort, ${displayName}!
        </h1>

        <p style="font-size: 14.5px; line-height: 1.6; color: #57534e; margin: 0 0 22px 0;">
          Your seat has been reserved. You now have access to your live interactive masterclasses, industry project codebases, and verified certificates.
        </p>

        <!-- Order & Enrollment Details Card -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafaf9; border: 1px solid #e7e5e4; border-radius: 10px; margin-bottom: 24px;">
          <tr>
            <td style="padding: 20px 22px;">
              <div style="font-size: 11px; font-weight: 800; color: #7c2d12; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 14px;">
                Enrollment Receipt
              </div>
              
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 13.5px;">
                <tr>
                  <td style="padding: 7px 0; color: #78716c; width: 130px;">Program:</td>
                  <td style="padding: 7px 0; font-weight: 800; color: #1c1917;">
                    ${data.courseTitle}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; color: #78716c; border-top: 1px solid #f5f5f4;">Batch:</td>
                  <td style="padding: 7px 0; font-weight: 700; color: #ea580c; border-top: 1px solid #f5f5f4;">
                    ${data.batchName || 'Weekend Industrial Cohort 2026'}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; color: #78716c; border-top: 1px solid #f5f5f4;">Amount Paid:</td>
                  <td style="padding: 7px 0; font-weight: 800; color: #059669; border-top: 1px solid #f5f5f4;">
                    ₹${data.amountPaid?.toLocaleString('en-IN') || 0}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; color: #78716c; border-top: 1px solid #f5f5f4;">Payment ID:</td>
                  <td style="padding: 7px 0; font-family: monospace; font-size: 12px; color: #57534e; border-top: 1px solid #f5f5f4;">
                    ${data.paymentId}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- CTA Button -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
          <tr>
            <td align="center">
              <a href="${myLearningUrl}" target="_blank" style="display: inline-block; background-color: #ea580c; color: #ffffff; padding: 13px 32px; border-radius: 99px; font-size: 14.5px; font-weight: 700; text-decoration: none; box-shadow: 0 4px 14px rgba(234,88,12,0.25);">
                Access My Learning Dashboard &rarr;
              </a>
            </td>
          </tr>
        </table>

        <p style="font-size: 13px; line-height: 1.5; color: #78716c; margin: 0;">
          Need help? Reply directly to this email or reach us anytime at <a href="mailto:${EMAIL_USER}" style="color: #ea580c; text-decoration: underline;">${EMAIL_USER}</a>.
        </p>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td align="center" style="background-color: #fafaf9; padding: 18px 24px; border-top: 1px solid #e7e5e4; font-size: 11px; color: #78716c; text-align: center; line-height: 1.6;">
        Sent securely by <strong>Binary Vidya</strong> &bull; Bengaluru, Karnataka, India - 560001<br />
        You received this email because you enrolled in <strong>${data.courseTitle}</strong> on <a href="${portalUrl}" style="color: #ea580c; text-decoration: underline;">Binary Vidya</a>.<br />
        &copy; ${new Date().getFullYear()} Binary Vidya. All rights reserved.
      </td>
    </tr>
  </table>
</body>
</html>`;

    const fromAddress = process.env.EMAIL_FROM || `"Binary Vidya" <${EMAIL_USER}>`;
    const mailOptions = {
      from: fromAddress,
      to: data.userEmail,
      replyTo: EMAIL_USER,
      subject: `Enrollment Confirmed: Welcome to ${data.courseTitle}!`,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'Priority': 'urgent',
        'Auto-Submitted': 'auto-generated',
      },
      text: plainText,
      html: htmlContent,
    };

    const info = await mailClient.sendMail(mailOptions);
    console.log(`[Enrollment Email Sent] To: ${data.userEmail} | MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error(`[Enrollment Email Error] To: ${data.userEmail}:`, error?.message || error);
    return { success: false, error: error?.message || 'Unknown error' };
  }
};
