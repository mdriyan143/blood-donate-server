import { Router } from "express";
import multer from "multer";
import { env } from "../../config/env.js";
import { limiter } from "../../middlewares/rateLimit.js";
import { AppError } from "../../utils/AppError.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

/** Check the file signature rather than trusting the client's MIME type. */
export function isSupportedImage(buffer: Buffer): boolean {
  const jpeg = buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const webp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  return jpeg || png || webp;
}

export const uploadRouter = Router();

// Public because registration needs an avatar before an account exists.
uploadRouter.post("/avatar", limiter(10, 10), upload.single("image"), async (req, res) => {
  if (!req.file) throw new AppError(400, "Choose an image to upload");
  if (!isSupportedImage(req.file.buffer)) throw new AppError(400, "Use a JPG, PNG or WebP image");
  if (!env.IMGBB_API_KEY) throw new AppError(503, "Image uploads are not configured yet");

  const form = new FormData();
  form.set("image", req.file.buffer.toString("base64"));
  const response = await fetch(`${env.IMGBB_UPLOAD_URL}?key=${encodeURIComponent(env.IMGBB_API_KEY)}`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(15_000),
  }).catch(() => undefined);

  const body = (await response?.json().catch(() => undefined)) as { data?: { url?: string } } | undefined;
  if (!response?.ok || !body?.data?.url) throw new AppError(502, "The image host could not save your photo");
  res.status(201).json({ url: body.data.url });
});
