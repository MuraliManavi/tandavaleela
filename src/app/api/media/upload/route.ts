import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";


const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
]);

function sha1(value: string) {
  return createHash("sha1").update(value).digest("hex");
}

export async function POST(request: NextRequest) {
  const session = await requireRole(["ADMIN"]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "Media storage is not configured" }, { status: 503 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a file to upload" }, { status: 400 });
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File must be between 1 byte and 20 MB" }, { status: 413 });
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = "tandava-leela";
    const publicId = randomUUID();
    const signatureBase = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = sha1(signatureBase);

    const cloudForm = new FormData();
    cloudForm.set("file", file);
    cloudForm.set("api_key", apiKey);
    cloudForm.set("timestamp", timestamp);
    cloudForm.set("folder", folder);
    cloudForm.set("public_id", publicId);
    cloudForm.set("signature", signature);

    const resourceType = file.type.startsWith("video/") ? "video" : "image";
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
      { method: "POST", body: cloudForm, cache: "no-store" },
    );
    const result = (await response.json()) as {
      secure_url?: string;
      public_id?: string;
      resource_type?: string;
      bytes?: number;
      format?: string;
      error?: { message?: string };
    };

    if (!response.ok || !result.secure_url) {
      console.error("Cloudinary upload failed:", result.error?.message ?? response.statusText);
      return NextResponse.json({ error: "Cloudinary upload failed" }, { status: 502 });
    }

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      mimeType: file.type,
      sizeBytes: result.bytes ?? file.size,
      kind: resourceType === "video" ? "VIDEO" : "IMAGE",
    }, { status: 201 });
  } catch (error) {
    console.error("Media upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
