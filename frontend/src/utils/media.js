import { SERVER_ORIGIN } from "../api/axios";

export function resolveCoverUrl(coverImage) {
  if (!coverImage) {
    return coverImage;
  }

  if (coverImage.startsWith("/static/")) {
    return `${SERVER_ORIGIN}${coverImage}`;
  }

  return coverImage;
}
