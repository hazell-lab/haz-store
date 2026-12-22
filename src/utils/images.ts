// smaller copies saved next to each product photo, as name-320.webp and name-640.webp
export const PHOTO_WIDTHS = [320, 640];
const FULL_WIDTH = 1000;
const PRODUCT_PHOTO = /\/assets\/products\/[^/]+\.webp$/;

export function photoAtWidth(src: string, width: number) {
  return src.replace(/\.webp$/, "-" + width + ".webp");
}

// the sizes the browser can pick from, or undefined for images without smaller copies
export function getPhotoSrcSet(src: string) {
  if (!PRODUCT_PHOTO.test(src)) {
    return undefined;
  }
  return [...PHOTO_WIDTHS.map((width) => photoAtWidth(src, width) + " " + width + "w"), src + " " + FULL_WIDTH + "w"].join(", ");
}
