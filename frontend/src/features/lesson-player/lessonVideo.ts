export function slugifyLessonTitle(title: string): string {
  return title
    .replace(/^\s*\d+(\.\d+)*\s*/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getLessonVideoUrls(title: string): {
  slug: string;
  videoUrl: string;
  captionsUrl: string;
  posterUrl: string;
} {
  const slug = slugifyLessonTitle(title);
  const baseUrl = import.meta.env.BASE_URL || '/';
  const videoBase = (import.meta.env.VITE_VIDEO_BASE_URL as string | undefined)?.replace(/\/+$/, '')
    || `${baseUrl.replace(/\/+$/, '')}/videos`;

  return {
    slug,
    videoUrl: `${videoBase}/${slug}.mp4`,
    captionsUrl: `${videoBase}/${slug}.vtt`,
    posterUrl: `${baseUrl}assets/avatar.jpg`,
  };
}
