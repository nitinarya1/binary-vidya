import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { LiveSession } from '../../../../lib/models';
import { getAuthUser, isStaffUser } from '../../../../lib/server-auth';

async function denyUnlessStaff(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ success: false, message: 'Authentication required' }, { status: 401 });
  if (!isStaffUser(user)) return NextResponse.json({ success: false, message: 'Instructor or admin access required' }, { status: 403 });
  return null;
}

export const dynamic = 'force-dynamic';

// GET /api/live/sessions
export async function GET(req: Request) {
  try {
    await connectDB();
    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const courseId = url.searchParams.get('courseId');

    const query: any = {};
    if (status) query.status = status;
    if (courseId) query.courseId = courseId;

    let sessions = await LiveSession.find(query).sort({ scheduledAt: -1 }).lean();

    // If no live sessions exist in DB yet, create a default active weekend live session so students & instructors can immediately test the classroom!
    if (!sessions || sessions.length === 0) {
      const defaultMeetingId = 'frontend-developer-weekend-live';
      const existing = await LiveSession.findOne({ meetingId: defaultMeetingId });
      if (!existing) {
        const created = await LiveSession.create({
          title: 'Frontend Web Engineering & React 19 Architecture Live Session',
          courseTitle: 'Frontend Developer Training & Internship',
          courseId: 'frontend-developer-training-internship',
          instructorName: 'Nitin Arya (Technical Lead)',
          instructorEmail: 'nitin@binaryvidya.com',
          meetingId: defaultMeetingId,
          description: 'Live interactive weekend cohort covering full-stack component systems, state management, and real-time WebRTC architecture.',
          scheduledAt: new Date(),
          status: 'live',
          startedAt: new Date(),
          attendeesCount: 1,
        });
        sessions = [created.toObject() as any];
      } else {
        sessions = [existing.toObject() as any];
      }
    }

    return NextResponse.json({
      success: true,
      sessions,
    });
  } catch (err: any) {
    console.error('[GET /api/live/sessions Error]:', err);
    return NextResponse.json({ success: false, message: 'Failed to fetch live sessions' }, { status: 500 });
  }
}

// POST /api/live/sessions
export async function POST(req: Request) {
  try {
    const denied = await denyUnlessStaff(req);
    if (denied) return denied;
    await connectDB();
    const body = await req.json();
    const {
      title,
      courseTitle,
      courseId,
      targetType = 'course',
      section = 'training',
      thumbnail = '',
      instructorName,
      instructorEmail,
      description,
      scheduledAt,
      status = 'scheduled',
    } = body;

    if (!title || !courseTitle || !courseId || !instructorEmail) {
      return NextResponse.json({ success: false, message: 'Missing required session parameters' }, { status: 400 });
    }

    const meetingId = `bv-live-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newSession = await LiveSession.create({
      title,
      courseTitle,
      courseId,
      targetType,
      section,
      thumbnail,
      instructorName: instructorName || 'Binary Vidya Lead Faculty',
      instructorEmail,
      meetingId,
      description: description || '',
      scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
      status: status === 'live' ? 'live' : 'scheduled',
      startedAt: status === 'live' ? new Date() : undefined,
    });

    return NextResponse.json({
      success: true,
      message: status === 'live' ? 'Live session started!' : 'Live session scheduled successfully!',
      session: newSession,
    });
  } catch (err: any) {
    console.error('[POST /api/live/sessions Error]:', err);
    return NextResponse.json({ success: false, message: 'Failed to create session' }, { status: 500 });
  }
}

// PUT /api/live/sessions (Update / Edit / Change status of live session)
export async function PUT(req: Request) {
  try {
    const denied = await denyUnlessStaff(req);
    if (denied) return denied;
    await connectDB();
    const body = await req.json();
    const {
      id,
      meetingId,
      title,
      courseTitle,
      courseId,
      targetType,
      section,
      thumbnail,
      description,
      scheduledAt,
      status,
      instructorName,
    } = body;

    const targetId = id || meetingId;
    if (!targetId) {
      return NextResponse.json({ success: false, message: 'Missing session ID or meeting ID' }, { status: 400 });
    }

    const updateFields: any = {};
    if (title !== undefined) updateFields.title = title;
    if (courseTitle !== undefined) updateFields.courseTitle = courseTitle;
    if (courseId !== undefined) updateFields.courseId = courseId;
    if (targetType !== undefined) updateFields.targetType = targetType;
    if (section !== undefined) updateFields.section = section;
    if (thumbnail !== undefined) updateFields.thumbnail = thumbnail;
    if (description !== undefined) updateFields.description = description;
    if (instructorName !== undefined) updateFields.instructorName = instructorName;
    if (scheduledAt !== undefined) updateFields.scheduledAt = new Date(scheduledAt);
    if (status !== undefined) {
      updateFields.status = status;
      if (status === 'live') updateFields.startedAt = new Date();
      if (status === 'ended') updateFields.endedAt = new Date();
    }

    const updated = await LiveSession.findOneAndUpdate(
      { $or: [{ meetingId: targetId }, { _id: targetId.match(/^[0-9a-fA-F]{24}$/) ? targetId : null }] },
      { $set: updateFields },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Live session updated successfully',
      session: updated,
    });
  } catch (err: any) {
    console.error('[PUT /api/live/sessions Error]:', err);
    return NextResponse.json({ success: false, message: 'Failed to update session' }, { status: 500 });
  }
}

// DELETE /api/live/sessions
export async function DELETE(req: Request) {
  try {
    const denied = await denyUnlessStaff(req);
    if (denied) return denied;
    await connectDB();
    const url = new URL(req.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, message: 'Missing session ID' }, { status: 400 });
    }

    const deleted = await LiveSession.findOneAndDelete({
      $or: [{ meetingId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Session not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Live session removed successfully',
    });
  } catch (err: any) {
    console.error('[DELETE /api/live/sessions Error]:', err);
    return NextResponse.json({ success: false, message: 'Failed to delete session' }, { status: 500 });
  }
}
