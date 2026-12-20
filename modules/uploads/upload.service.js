import { httpError } from "../../utils/helpers.js";

// checks the first bytes of the file (JPG, PNG or WebP) instead of trusting the browser
export function isSupportedImage(buffer) {
  const jpeg = buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const webp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  return jpeg || png || webp;
}

// sends the image to ImgBB and returns its public link
export async function uploadToImgbb(buffer) {
  if (!process.env.IMGBB_API_KEY) throw httpError(503, "Image uploads are not configured yet");

  const form = new FormData();
  form.set("image", buffer.toString("base64"));
  const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(process.env.IMGBB_API_KEY)}`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(15_000),
  }).catch(() => undefined);

  const body = await response?.json().catch(() => undefined);
  if (!response?.ok || !body?.data?.url) throw httpError(502, "The image host could not save your photo");
  return body.data.url;
}
