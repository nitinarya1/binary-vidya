import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User } from '../../../../lib/models';
import { isSuperAdminEmail, SUPER_ADMIN_EMAILS } from '../../../../lib/auth-helpers';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

// Super Administrator or HR Team member authentication guard
async function authenticateTeamAdmin(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Authorization token required', status: 401 };
  }

  const token = authHeader.split(' ')[1];
  let decoded: any;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return { error: 'Invalid or expired session', status: 401 };
  }

  await connectDB();
  const requester: any = await User.findById(decoded.id).lean();
  if (!requester) {
    return { error: 'Administrator account not found', status: 404 };
  }

  if (requester.teamStatus === 'suspended') {
    return {
      error: 'Forbidden: Your administrator account has been suspended.',
      status: 403,
    };
  }

  const { isSuperAdminEmail } = await import('../../../../lib/auth-helpers');
  const isSuper = isSuperAdminEmail(requester.email);
  const isHRTeam = Boolean(
    requester.isTeamMember &&
    (
      (requester.department && requester.department.toLowerCase().includes('hr')) ||
      requester.permissions?.manageTeam
    )
  );

  // Both aryar0779@gmail.com / Super Admins and HR team members can manage the team
  if (!isSuper && !isHRTeam) {
    return {
      error: 'Forbidden: Super Administrator or HR Team access required to manage team members.',
      status: 403,
    };
  }

  return { requester, isSuper, isHRTeam };
}

// GET: Fetch all team members and access statistics
export async function GET(req: Request) {
  try {
    const authResult = await authenticateTeamAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    await connectDB();

    // Query all team members or admin role accounts
    const teamMembers = await User.find(
      {
        $or: [
          { isTeamMember: true },
          { role: 'admin' },
          { email: { $in: SUPER_ADMIN_EMAILS } },
        ],
      },
      '-password'
    )
      .sort({ createdAt: -1 })
      .lean();

    const { isRootSuperAdminEmail, isSuperAdminEmail } = await import('../../../../lib/auth-helpers');

    // Filter out Sales/CRM agents so they only appear in the dedicated /sales/team portal
    const staffMembersOnly = teamMembers.filter((m: any) => {
      const isSuper = isSuperAdminEmail(m.email);
      if (isSuper) return true; // Super admins always visible

      const deptLower = (m.department || '').toLowerCase();
      const hasSalesTeam = Boolean(m.salesTeam);
      const isSalesDept = ['csm', 'bda', 'lead generation', 'sales'].some((role) => deptLower.includes(role));
      const isAgentRole = m.role === 'agent' || m.role === 'sales_admin';

      // If user is part of sales/CRM, exclude from Super Admin staff list
      return !hasSalesTeam && !isSalesDept && !isAgentRole;
    });

    const formatted = staffMembersOnly.map((m: any) => {
      const isSuper = isSuperAdminEmail(m.email);
      const isRoot = isRootSuperAdminEmail(m.email);
      const isMemberHR = (m.department || '').toLowerCase().includes('hr');
      return {
        id: m._id.toString(),
        name: m.name,
        email: m.email || '',
        phone: m.phone || '',
        department: isSuper ? (isRoot ? 'Executive (Root Super Admin)' : 'Executive (Super Admin)') : (m.department || 'Operations'),
        role: m.role || 'admin',
        isSuperAdmin: isSuper,
        isRootSuperAdmin: isRoot,
        isTeamMember: Boolean(m.isTeamMember || isSuper),
        teamStatus: m.teamStatus || 'active',
        permissions: isSuper
          ? {
              manageCourses: true,
              manageTraining: true,
              manageCareers: true,
              viewAnalytics: true,
              manageCertificates: true,
              manageTeam: true,
            }
          : {
              manageCourses: Boolean(m.permissions?.manageCourses),
              manageTraining: Boolean(m.permissions?.manageTraining),
              manageCareers: Boolean(m.permissions?.manageCareers),
              viewAnalytics: Boolean(m.permissions?.viewAnalytics),
              manageCertificates: Boolean(m.permissions?.manageCertificates),
              manageTeam: Boolean(m.permissions?.manageTeam) || isMemberHR,
            },
        avatar: m.avatar || '',
        createdAt: m.createdAt,
      };
    });

    const metrics = {
      total: formatted.length,
      active: formatted.filter((m: any) => m.teamStatus === 'active').length,
      suspended: formatted.filter((m: any) => m.teamStatus === 'suspended').length,
      hrCount: formatted.filter((m: any) => (m.department || '').toLowerCase().includes('hr')).length,
      contentCount: formatted.filter((m: any) => (m.department || '').toLowerCase().includes('content')).length,
      operationsCount: formatted.filter((m: any) => (m.department || '').toLowerCase().includes('op')).length,
    };

    return NextResponse.json({
      success: true,
      teamMembers: formatted,
      metrics,
    });
  } catch (error: any) {
    console.error('[Admin Team GET Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch team members' },
      { status: 500 }
    );
  }
}

// POST: Add a new team member with department & permissions (Super Admin & HR Team)
export async function POST(req: Request) {
  try {
    const authResult = await authenticateTeamAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    const body = await req.json();
    const { name, email, phone, password, department, permissions, teamStatus } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'Full name, email address, and temporary password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must contain at least 6 characters' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // HR restriction: HR team cannot create Super Administrator accounts
    const { isSuperAdminEmail } = await import('../../../../lib/auth-helpers');
    if (!authResult.isSuper && isSuperAdminEmail(normalizedEmail)) {
      return NextResponse.json(
        { success: false, message: 'HR Team members cannot create Super Administrator accounts.' },
        { status: 403 }
      );
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return NextResponse.json(
        { success: false, message: `An account with email "${normalizedEmail}" already exists in the system.` },
        { status: 400 }
      );
    }

    if (phone && phone.trim()) {
      const existingPhone = await User.findOne({ phone: phone.trim() });
      if (existingPhone) {
        return NextResponse.json(
          { success: false, message: `An account with phone number "${phone.trim()}" already exists in the system.` },
          { status: 400 }
        );
      }
    }

    // Reject Sales / CRM department creation from Super Admin dashboard
    const isSalesDept = ['csm', 'bda', 'lead generation', 'sales'].some((role) =>
      (department || '').toLowerCase().includes(role)
    );
    if (isSalesDept) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Sales & CRM agents (CSM, BDA, Lead Generation) cannot be added from Super Admin. Please add and manage them via the dedicated Sales Team portal at /sales/team.',
        },
        { status: 400 }
      );
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Normalize department & permissions
    const memberDepartment = department || 'General Team';
    const isMemberHR = memberDepartment.toLowerCase().includes('hr');
    const memberPermissions = {
      manageCourses: Boolean(permissions?.manageCourses),
      manageTraining: Boolean(permissions?.manageTraining),
      manageCareers: Boolean(permissions?.manageCareers),
      viewAnalytics: Boolean(permissions?.viewAnalytics),
      manageCertificates: Boolean(permissions?.manageCertificates),
      manageTeam: Boolean(permissions?.manageTeam) || isMemberHR,
    };

    const newMember: any = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || undefined,
      password: hashedPassword,
      role: 'admin',
      isTeamMember: true,
      department: memberDepartment,
      permissions: memberPermissions,
      teamStatus: teamStatus === 'suspended' ? 'suspended' : 'active',
      isVerified: true,
      authProvider: 'local',
      mustChangePassword: true,
    });

    try {
      const { sendTeamCredentialsEmail } = await import('../../../../lib/serverMailer');
      const isSalesRole = ['CSM', 'BDA', 'Lead Generation', 'Sales', 'Counselor', 'Agent'].some((r) =>
        (memberDepartment || '').toLowerCase().includes(r.toLowerCase())
      );
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com').replace(/\/+$/, '');
      const targetLoginUrl = isSalesRole
        ? `${baseUrl}/sales/login`
        : `${baseUrl}/login`;

      await sendTeamCredentialsEmail({
        name: newMember.name,
        email: newMember.email,
        temporaryPassword: password,
        department: memberDepartment,
        permissions: memberPermissions,
        loginUrl: targetLoginUrl,
      });
      console.log(`[Admin Team Route] Staff welcome credentials sent to ${newMember.email} (Login: ${targetLoginUrl})`);
    } catch (mailErr) {
      console.error('[Send Team Credentials Email Error]:', mailErr);
    }

    return NextResponse.json(
      {
        success: true,
        message: `Team member "${newMember.name}" successfully added to the ${memberDepartment} department! Login credentials have been emailed to ${newMember.email}.`,
        member: {
          id: newMember._id.toString(),
          name: newMember.name,
          email: newMember.email,
          phone: newMember.phone,
          department: newMember.department,
          permissions: newMember.permissions,
          teamStatus: newMember.teamStatus,
          role: newMember.role,
          mustChangePassword: true,
          createdAt: newMember.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('[Admin Team POST Error]:', error);
    let message = error.message || 'Failed to create team member';
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      message = `An account with this ${field} already exists in the system.`;
    }
    return NextResponse.json(
      { success: false, message },
      { status: error.code === 11000 ? 400 : 500 }
    );
  }
}

// PUT: Update team member permissions, department, status, or password (Super Admin & HR Team)
export async function PUT(req: Request) {
  try {
    const authResult = await authenticateTeamAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    const body = await req.json();
    const { id, name, phone, department, permissions, teamStatus, password } = body;

    if (!id || typeof id !== 'string' || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json({ success: false, message: 'Member ID is required for updating' }, { status: 400 });
    }

    const member = await User.findById(id);
    if (!member) {
      return NextResponse.json({ success: false, message: 'Team member record not found' }, { status: 404 });
    }

    // Safety guard: Protect root super admin account (aryar0779@gmail.com) from suspension
    const { isRootSuperAdminEmail, isSuperAdminEmail } = await import('../../../../lib/auth-helpers');
    const isRoot = isRootSuperAdminEmail(member.email);
    if (isRoot && teamStatus === 'suspended') {
      return NextResponse.json(
        { success: false, message: 'Root Super Administrator account (aryar0779@gmail.com) cannot be suspended.' },
        { status: 400 }
      );
    }

    // HR restriction: HR cannot modify Super Administrator accounts
    if (!authResult.isSuper && isSuperAdminEmail(member.email)) {
      return NextResponse.json(
        { success: false, message: 'HR Team members cannot modify Super Administrator accounts.' },
        { status: 403 }
      );
    }

    const isSelf = String(member._id) === String(authResult.requester._id);
    const isAlreadyStaff = Boolean(
      member.isTeamMember || member.department || Object.values((member as any).permissions || {}).some(Boolean)
    );

    // HR can only manage people who are already on the team. Turning a student into
    // staff, or setting anyone's password, is reserved for super admins.
    if (!authResult.isSuper) {
      if (!isAlreadyStaff) {
        return NextResponse.json(
          { success: false, message: 'Only a Super Administrator can add someone to the team.' },
          { status: 403 }
        );
      }
      if (password) {
        return NextResponse.json(
          { success: false, message: 'Only a Super Administrator can set a team member’s password.' },
          { status: 403 }
        );
      }
      if (isSelf && (permissions || department || teamStatus)) {
        return NextResponse.json(
          { success: false, message: 'You can’t change your own access. Ask a Super Administrator.' },
          { status: 403 }
        );
      }
    }

    const updateFields: any = { isTeamMember: true };

    if (name) updateFields.name = name.trim();
    if (phone !== undefined) updateFields.phone = phone.trim() || undefined;
    if (department && !isRoot) updateFields.department = department;
    if (teamStatus && !isRoot) updateFields.teamStatus = teamStatus;

    if (permissions && !isRoot) {
      const isMemberHR = (department || member.department || '').toLowerCase().includes('hr');
      updateFields.permissions = {
        manageCourses: Boolean(permissions.manageCourses),
        manageTraining: Boolean(permissions.manageTraining),
        manageCareers: Boolean(permissions.manageCareers),
        viewAnalytics: Boolean(permissions.viewAnalytics),
        manageCertificates: Boolean(permissions.manageCertificates),
        manageTeam: Boolean(permissions.manageTeam) || isMemberHR,
      };
    }

    if (password && password.trim().length >= 6) {
      const salt = await bcrypt.genSalt(10);
      updateFields.password = await bcrypt.hash(password.trim(), salt);
      // A password set by someone else is temporary: the member must choose their own.
      updateFields.mustChangePassword = true;
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: false }
    );

    return NextResponse.json({
      success: true,
      message: `Account status updated successfully to "${updated?.teamStatus || teamStatus}"!`,
      member: {
        id: updated?._id?.toString() || member._id.toString(),
        name: updated?.name || member.name,
        email: updated?.email || member.email,
        phone: updated?.phone || member.phone,
        department: updated?.department || member.department,
        permissions: updated?.permissions || member.permissions,
        teamStatus: updated?.teamStatus || teamStatus || 'active',
        role: updated?.role || member.role,
        updatedAt: updated?.updatedAt,
      },
    });
  } catch (error: any) {
    console.error('[Admin Team PUT Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update team member' },
      { status: 500 }
    );
  }
}

// DELETE: Remove team member (Super Admin & HR Team)
export async function DELETE(req: Request) {
  try {
    const authResult = await authenticateTeamAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, message: 'Member ID is required' }, { status: 400 });
    }

    const member = await User.findById(id);
    if (!member) {
      return NextResponse.json({ success: false, message: 'Team member record not found' }, { status: 404 });
    }

    const { requester } = authResult;

    // Self-deletion guard: An admin cannot delete themselves
    if (requester._id.toString() === member._id.toString()) {
      return NextResponse.json(
        {
          success: false,
          message: 'Action Blocked: You cannot delete your own active administrator account.',
        },
        { status: 400 }
      );
    }

    // STRICT IMMUTABILITY GUARD: The root Super Admin (aryar0779@gmail.com) can NEVER be deleted by anyone!
    const { isRootSuperAdminEmail, isSuperAdminEmail } = await import('../../../../lib/auth-helpers');
    if (isRootSuperAdminEmail(member.email)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Security Alert: The root Super Administrator account (aryar0779@gmail.com) is permanently protected and cannot be deleted.',
        },
        { status: 400 }
      );
    }

    // HR restriction: HR cannot delete Super Administrator accounts
    if (!authResult.isSuper && isSuperAdminEmail(member.email)) {
      return NextResponse.json(
        { success: false, message: 'HR Team members cannot delete Super Administrator accounts.' },
        { status: 403 }
      );
    }

    // HR may only remove staff accounts (never students, never themselves).
    if (!authResult.isSuper) {
      const isStaff = Boolean(
        member.isTeamMember || member.department || Object.values((member as any).permissions || {}).some(Boolean)
      );
      if (!isStaff || String(member._id) === String(authResult.requester._id)) {
        return NextResponse.json(
          { success: false, message: 'HR Team members can only remove other staff accounts.' },
          { status: 403 }
        );
      }
    }

    // All other super admins (by super admins) and staff members (by super admins or HR) CAN be deleted
    await User.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: `Account "${member.name}" (${member.email}) removed successfully.`,
    });
  } catch (error: any) {
    console.error('[Admin Team DELETE Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete team member' },
      { status: 500 }
    );
  }
}
