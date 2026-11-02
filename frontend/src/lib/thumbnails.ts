// Thumbnails uploaded through the admin panel are stored in MongoDB as base64
// data URIs. Embedding them in page HTML or list APIs made the homepage ~3 MB.
// Public responses swap each data URI for a small, cacheable URL served by
// /api/thumbnail/[kind]/[id]; anything that is already a normal URL passes through.

const isDataUri = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('data:');

const version = (doc: any) => (doc?.updatedAt ? new Date(doc.updatedAt).getTime() : 0);

export function courseThumbnailUrl(course: any): string {
  if (!isDataUri(course?.thumbnail)) return course?.thumbnail || '';
  return `/api/thumbnail/course/${course._id}?v=${version(course)}`;
}

export function programThumbnailUrl(program: any): string {
  if (!isDataUri(program?.thumbnail)) return program?.thumbnail || '';
  return `/api/thumbnail/program/${program._id}?v=${version(program)}`;
}

// Returns the course's chapters with lesson thumbnails swapped for URLs.
export function chaptersWithThumbnailUrls(course: any): any[] {
  const chapters = Array.isArray(course?.chapters) ? course.chapters : [];
  return chapters.map((ch: any) => ({
    ...ch,
    lessons: (Array.isArray(ch?.lessons) ? ch.lessons : []).map((lesson: any) =>
      isDataUri(lesson?.thumbnail) && lesson._id
        ? {
            ...lesson,
            thumbnail: `/api/thumbnail/course/${course._id}?lesson=${lesson._id}&v=${version(course)}`,
          }
        : lesson
    ),
  }));
}

// Parses a base64 data URI into bytes. Only raster image types are accepted
// so the endpoint can never serve SVG or HTML from this origin.
const ALLOWED_TYPES = new Set(['image/webp', 'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/avif']);

export function decodeImageDataUri(uri: string): { type: string; bytes: Buffer } | null {
  const match = /^data:([^;,]+);base64,([\s\S]*)$/.exec(uri);
  if (!match) return null;
  const type = match[1].toLowerCase();
  if (!ALLOWED_TYPES.has(type)) return null;
  return { type: type === 'image/jpg' ? 'image/jpeg' : type, bytes: Buffer.from(match[2], 'base64') };
}
