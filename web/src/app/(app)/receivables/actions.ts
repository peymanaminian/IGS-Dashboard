"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { Domain, UploadStatus } from "@/generated/prisma/enums";
import { saveUploadedFile } from "@/lib/uploads/storage";
import { processUpload } from "@/lib/uploads/process";

const receivablesPath = "/receivables";

export type UploadFormState = { error?: string } | undefined;

export async function uploadReceivablesFileAction(
  _prevState: UploadFormState,
  formData: FormData,
): Promise<UploadFormState> {
  const session = await requireSession();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "فایلی انتخاب نشده است." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = await saveUploadedFile(file.name, buffer);

  const upload = await prisma.upload.create({
    data: {
      domain: Domain.RECEIVABLES,
      originalName: file.name,
      storagePath,
      status: UploadStatus.PENDING,
      uploadedById: session.user.id,
    },
  });

  await processUpload(upload.id, buffer);

  revalidatePath(receivablesPath);
}
