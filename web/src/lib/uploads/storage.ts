import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

// TODO: برای دیپلوی واقعی روی هاست بدون دیسک پایدار (مثل اکثر سرورلس‌ها)، این باید به
// یک Blob storage (مثل S3) منتقل شود. برای فاز فعلی، دیسک محلی کافی است.
const UPLOADS_DIR = path.join(process.cwd(), "var", "uploads");

export async function saveUploadedFile(fileName: string, buffer: Buffer): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });
  const safeName = `${Date.now()}-${fileName.replace(/[^\w.\-؀-ۿ]/g, "_")}`;
  const fullPath = path.join(UPLOADS_DIR, safeName);
  await writeFile(fullPath, buffer);
  return path.relative(process.cwd(), fullPath);
}
