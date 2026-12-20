import { httpError } from "../../utils/helpers.js";
import { isSupportedImage, uploadToImgbb } from "./upload.service.js";

// POST /api/uploads/avatar   (public, because sign up needs a photo before the account exists)
export async function uploadAvatar(req, res) {
  if (!req.file) throw httpError(400, "Choose an image to upload");
  if (!isSupportedImage(req.file.buffer)) throw httpError(400, "Use a JPG, PNG or WebP image");

  res.status(201).json({ url: await uploadToImgbb(req.file.buffer) });
}
