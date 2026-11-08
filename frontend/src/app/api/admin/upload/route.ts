import { NextResponse } from 'next/server';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User } from '../../../../lib/models';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

const MB = 1024 * 1024;

// Only these file types may be uploaded, each with its own size cap. SVG is left out on
// purpose: it can carry scripts. Note that Vercel itself rejects request bodies over
// about 4.5 MB, so larger videos need a direct-to-Cloudinary upload.
const ALLOWED: Record<string, { kind: 'image' | 'video' | 'raw'; mime: RegExp; maxBytes: number }> = {
  png: { kind: 'image', mime: /^image\/png$/, maxBytes: 10 * MB },
  jpg: { kind: 'image', mime: /^image\/jpe?g$/, maxBytes: 10 * MB },
  jpeg: { kind: 'image', mime: /^image\/jpe?g$/, maxBytes: 10 * MB },
  webp: { kind: 'image', mime: /^image\/webp$/, maxBytes: 10 * MB },
  gif: { kind: 'image', mime: /^image\/gif$/, maxBytes: 10 * MB },
  mp4: { kind: 'video', mime: /^video\/mp4$/, maxBytes: 500 * MB },
  mov: { kind: 'video', mime: /^video\/quicktime$/, maxBytes: 500 * MB },
  webm: { kind: 'video', mime: /^video\/webm$/, maxBytes: 500 * MB },
  mkv: { kind: 'video', mime: /^video\/(x-)?matroska$/, maxBytes: 500 * MB },
  m4v: { kind: 'video', mime: /^video\/(x-)?m4v$|^video\/mp4$/, maxBytes: 500 * MB },
  pdf: { kind: 'raw', mime: /^application\/pdf$/, maxBytes: 25 * MB },
  ppt: { kind: 'raw', mime: /^application\/vnd\.ms-powerpoint$/, maxBytes: 50 * MB },
  pptx: { kind: 'raw', mime: /^application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation$/, maxBytes: 50 * MB },
  doc: { kind: 'raw', mime: /^application\/msword$/, maxBytes: 25 * MB },
  docx: { kind: 'raw', mime: /^application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document$/, maxBytes: 25 * MB },
};

// Uploads always land under binaryvidya/, in a folder name made of safe characters.
const safeFolder = (input: unknown) => {
  const v = typeof input === 'string' ? input.trim() : '';
  return /^binaryvidya(\/[a-z0-9_-]{1,40}){0,3}$/i.test(v) ? v : 'binaryvidya/media';
};

async function authenticateAdmin(req: Request) {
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

  const { isSuperAdminEmail } = await import('../../../../lib/auth-helpers');
  const isSuper = isSuperAdminEmail(requester.email) && requester.teamStatus !== 'suspended';
  const hasPerm =
    requester.isTeamMember &&
    requester.teamStatus !== 'suspended' &&
    (requester.permissions?.manageCourses || requester.permissions?.manageTraining);

  if (!isSuper && !hasPerm) {
    return { error: 'Access denied: Super Admin or Course/Training Management permission required', status: 403 };
  }

  return { requester };
}

export async function POST(req: Request) {
  try {
    const authResult = await authenticateAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    // Reject oversized requests before reading the body.
    const declared = Number(req.headers.get('content-length') || 0);
    if (declared > 501 * MB) {
      return NextResponse.json({ success: false, message: 'That file is too large.' }, { status: 413 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const folder = safeFolder(formData.get('folder'));

    if (!file || typeof file === 'string') {
      return NextResponse.json({ success: false, message: 'No file provided' }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME as string;
    const apiKey = process.env.CLOUDINARY_API_KEY as string;
    const apiSecret = process.env.CLOUDINARY_API_SECRET as string;

    const fileName = (file.name || 'file').slice(0, 200);
    const ext = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '';
    const rule = ALLOWED[ext];
    if (!rule) {
      return NextResponse.json(
        { success: false, message: 'Unsupported file type. Use an image (PNG, JPG, WebP, GIF), a video (MP4, MOV, WebM, MKV) or a document (PDF, PPT, DOC).' },
        { status: 415 }
      );
    }
    // Browsers sometimes send an empty or generic type; otherwise it must match the extension.
    if (file.type && file.type !== 'application/octet-stream' && !rule.mime.test(file.type)) {
      return NextResponse.json({ success: false, message: 'The file type doesn’t match its extension.' }, { status: 415 });
    }
    if (file.size === 0 || file.size > rule.maxBytes) {
      return NextResponse.json(
        { success: false, message: `File is too large. The limit for .${ext} files is ${Math.round(rule.maxBytes / MB)} MB.` },
        { status: 413 }
      );
    }

    const resourceType = rule.kind;

    const timestamp = Math.floor(Date.now() / 1000);
    const strToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(strToSign).digest('hex');

    const uploadFormData = new FormData();
    uploadFormData.append('file', file);
    uploadFormData.append('api_key', apiKey);
    uploadFormData.append('timestamp', timestamp.toString());
    uploadFormData.append('folder', folder);
    uploadFormData.append('signature', signature);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

    const cldRes = await fetch(uploadUrl, {
      method: 'POST',
      body: uploadFormData,
    });

    const cldData = await cldRes.json();

    if (!cldRes.ok || cldData.error) {
      console.error('[Cloudinary Upload Error]:', cldData.error);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to upload the file. Try again.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: cldData.secure_url || cldData.url,
      originalFilename: fileName,
      bytes: cldData.bytes,
      resourceType,
      format: cldData.format || ext,
    });
  } catch (error: any) {
    console.error('[Admin Upload Route Error]:', error);
    return NextResponse.json(
      { success: false, message: 'File upload failed' },
      { status: 500 }
    );
  }
}
