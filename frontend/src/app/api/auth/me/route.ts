import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User } from '../../../../lib/models';
import { isDefaultAdminEmail, hasAdminPanelAccess } from '../../../../lib/auth-helpers';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    } catch (e) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    await connectDB();
    // .lean() returns plain JS object — much faster than full Mongoose document
    const user: any = await User.findById(decoded.id).lean();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    const isTeamMember = Boolean(
      user.isTeamMember ||
      user.role === 'admin' ||
      user.department ||
      user.permissions?.manageCourses ||
      user.permissions?.manageTraining ||
      user.permissions?.manageCareers ||
      user.permissions?.manageTeam ||
      user.permissions?.viewAnalytics
    );

    // Only write to DB when role upgrade is actually needed — not on every session check
    // Only super admins and staff with admin-panel permissions are promoted (not sales agents).
    if (hasAdminPanelAccess(user) && user.role !== 'admin') {
      // Fire-and-forget the role update so we don't block the response
      User.findByIdAndUpdate(user._id, { role: 'admin', isTeamMember: true }).exec().catch(() => {});
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar || '',
        dateOfBirth: user.dateOfBirth || '',
        gender: user.gender || '',
        authProvider: user.authProvider,
        isTeamMember: user.isTeamMember || false,
        department: user.department || '',
        permissions: user.permissions || {},
        teamStatus: user.teamStatus || 'active',
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    });
  } catch (error: any) {
    console.error('[API Me Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Server error' },
      { status: 500 }
    );
  }
}
