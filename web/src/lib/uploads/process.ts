import "server-only";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { UploadStatus } from "@/generated/prisma/enums";
import { detectFileKind } from "./detect";
import { parseSalesInvoiceRows } from "../domain/sales-invoices/parse";
import { parseFinancialLedgerRows } from "../domain/financial-ledger/parse";

function readRows(buffer: Buffer): unknown[][] {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" }) as unknown[][];
}

/** فایل اکسل آپلودشده را پارس و در جداول مربوطه ذخیره می‌کند؛ وضعیت Upload را به‌روزرسانی می‌کند. */
export async function processUpload(uploadId: string, buffer: Buffer): Promise<void> {
  await prisma.upload.update({ where: { id: uploadId }, data: { status: UploadStatus.PROCESSING } });

  try {
    const rows = readRows(buffer);
    const kind = detectFileKind(rows);

    if (kind === "unknown") {
      await prisma.upload.update({
        where: { id: uploadId },
        data: { status: UploadStatus.FAILED, errorMessage: "نوع فایل شناسایی نشد.", processedAt: new Date() },
      });
      return;
    }

    let rowCount = 0;

    if (kind === "sales_invoices") {
      const parsed = parseSalesInvoiceRows(rows);
      if (parsed.length === 0) {
        await prisma.upload.update({
          where: { id: uploadId },
          data: { status: UploadStatus.FAILED, errorMessage: "هیچ ردیف معتبری در فایل یافت نشد.", processedAt: new Date() },
        });
        return;
      }
      await prisma.salesInvoiceRow.createMany({
        data: parsed.map((r) => ({ ...r, uploadId })),
      });
      rowCount = parsed.length;
    } else {
      const parsed = parseFinancialLedgerRows(rows);
      if (parsed.length === 0) {
        await prisma.upload.update({
          where: { id: uploadId },
          data: { status: UploadStatus.FAILED, errorMessage: "هیچ ردیف معتبری در فایل یافت نشد.", processedAt: new Date() },
        });
        return;
      }
      await prisma.financialLedgerEntry.createMany({
        data: parsed.map((r) => ({ ...r, uploadId })),
      });
      rowCount = parsed.length;
    }

    await prisma.upload.update({
      where: { id: uploadId },
      data: { status: UploadStatus.SUCCEEDED, fileType: kind, rowCount, processedAt: new Date() },
    });
  } catch (error) {
    await prisma.upload.update({
      where: { id: uploadId },
      data: {
        status: UploadStatus.FAILED,
        errorMessage: error instanceof Error ? error.message : "خطای ناشناخته در پردازش فایل.",
        processedAt: new Date(),
      },
    });
  }
}
