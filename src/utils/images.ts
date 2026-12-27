export type ThumbnailWidth = 160 | 320 | 640;

const UPLOADED_PHOTO = /^https?:\/\/[^?#]+\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/;

export const thumbnailUrl = (uri: string, width: ThumbnailWidth): string =>
  UPLOADED_PHOTO.test(uri) ? `${uri}?w=${width}` : uri;
