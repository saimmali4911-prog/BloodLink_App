import path from "path";
import WebSocket from "ws";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "./AppError";

function getStorageConfig(): {
  url: string;
  serviceRoleKey: string;
  bucket: string;
} {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_BUCKET?.trim();

  if (!url || !serviceRoleKey || !bucket) {
    throw new AppError("Supabase Storage is not configured", 500);
  }

  return { url, serviceRoleKey, bucket };
}

function getSupabaseClient(): { client: SupabaseClient; bucket: string } {
  const { url, serviceRoleKey, bucket } = getStorageConfig();
  const client = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      transport: WebSocket as unknown as typeof globalThis.WebSocket,
    },
  });
  return { client, bucket };
}

export function sanitizeFileName(originalName: string): string {
  const baseName = path.basename(originalName || "report");
  const cleaned = baseName
    .replace(/\.\./g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return cleaned || "report";
}

export async function uploadReportFile(
  userId: string,
  file: Express.Multer.File
): Promise<string> {
  const { client, bucket } = getSupabaseClient();
  const safeName = sanitizeFileName(file.originalname);
  const filePath = `donors/${userId}/${Date.now()}-${safeName}`;

  const { error } = await client.storage
    .from(bucket)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new AppError(`Failed to upload report: ${error.message}`, 502);
  }

  return filePath;
}

export async function getReportSignedUrl(
  filePath: string,
  expiresInSeconds = 300
): Promise<string> {
  const { client, bucket } = getSupabaseClient();

  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(filePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new AppError("Failed to generate signed URL for report", 502);
  }

  return data.signedUrl;
}

export async function deleteReportFile(filePath: string): Promise<void> {
  const { client, bucket } = getSupabaseClient();
  await client.storage.from(bucket).remove([filePath]);
}
