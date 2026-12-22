export type McpSocialPublishInput = {
  message: string;
  offer_id?: string;
  image_url?: string;
  video_url?: string;
  platforms: Array<'facebook' | 'instagram'>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isPublicHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    if (!host.includes('.') || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return false;
    return true;
  } catch {
    return false;
  }
}

export function validateMcpSocialPublishInput(value: unknown): McpSocialPublishInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const args = value as Record<string, unknown>;
  const message = typeof args.message === 'string' ? args.message.trim() : '';
  const platforms = args.platforms === undefined ? ['facebook', 'instagram'] : args.platforms;
  const imageUrl = args.image_url === undefined ? '' : args.image_url;
  const videoUrl = args.video_url === undefined ? '' : args.video_url;
  const offerId = args.offer_id;

  if (!message || message.length > 5000 || !Array.isArray(platforms) || platforms.length < 1 || platforms.length > 2) return null;
  if (platforms.some(platform => platform !== 'facebook' && platform !== 'instagram')) return null;
  if (new Set(platforms).size !== platforms.length) return null;
  if (platforms.includes('instagram') && message.length > 2200) return null;
  if (offerId !== undefined && (typeof offerId !== 'string' || !UUID.test(offerId))) return null;
  if (imageUrl && videoUrl) return null;
  if (imageUrl && !isPublicHttpsUrl(imageUrl)) return null;
  if (videoUrl && !isPublicHttpsUrl(videoUrl)) return null;
  if (platforms.includes('instagram') && !imageUrl && !videoUrl) return null;

  return {
    message,
    ...(offerId ? { offer_id: offerId as string } : {}),
    ...(imageUrl ? { image_url: imageUrl as string } : {}),
    ...(videoUrl ? { video_url: videoUrl as string } : {}),
    platforms: platforms as Array<'facebook' | 'instagram'>,
  };
}
