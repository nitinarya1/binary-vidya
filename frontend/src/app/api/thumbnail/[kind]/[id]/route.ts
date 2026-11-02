import mongoose from 'mongoose';
import { connectDB } from '../../../../../lib/db';
import { Course, TrainingInternship } from '../../../../../lib/models';
import { decodeImageDataUri } from '../../../../../lib/thumbnails';

export const dynamic = 'force-dynamic';

const notFound = () => new Response('Not found', { status: 404 });

// Serves a course, program or lesson thumbnail stored as a data URI.
// URLs carry ?v=<updatedAt>, so responses can be cached for a year.
export async function GET(req: Request, { params }: { params: { kind: string; id: string } }) {
  const { kind, id } = params;
  if ((kind !== 'course' && kind !== 'program') || !mongoose.isValidObjectId(id)) return notFound();
  const lessonId = new URL(req.url).searchParams.get('lesson');
  if (lessonId && (kind !== 'course' || !mongoose.isValidObjectId(lessonId))) return notFound();

  try {
    await connectDB();
    let thumbnail: string | undefined;

    if (kind === 'course' && lessonId) {
      const course: any = await Course.findById(id).select('chapters.lessons._id chapters.lessons.thumbnail').lean();
      for (const ch of course?.chapters || []) {
        const lesson = (ch.lessons || []).find((l: any) => String(l._id) === lessonId);
        if (lesson) {
          thumbnail = lesson.thumbnail;
          break;
        }
      }
    } else if (kind === 'course') {
      const course: any = await Course.findById(id).select('thumbnail').lean();
      thumbnail = course?.thumbnail;
    } else {
      const program: any = await TrainingInternship.findById(id).select('thumbnail').lean();
      thumbnail = program?.thumbnail;
    }

    if (!thumbnail) return notFound();
    if (/^https?:\/\//.test(thumbnail)) return Response.redirect(thumbnail, 302);

    const image = decodeImageDataUri(thumbnail);
    if (!image) return notFound();

    return new Response(new Uint8Array(image.bytes), {
      headers: {
        'Content-Type': image.type,
        'Content-Length': String(image.bytes.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('[Thumbnail Error]:', err);
    return new Response('Error loading thumbnail', { status: 500 });
  }
}
