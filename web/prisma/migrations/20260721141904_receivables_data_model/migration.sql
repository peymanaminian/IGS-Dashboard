-- CreateTable
CREATE TABLE "sales_invoice_rows" (
    "id" TEXT NOT NULL,
    "uploadId" TEXT NOT NULL,
    "invoiceNo" TEXT NOT NULL,
    "customerRaw" TEXT NOT NULL,
    "caseCode" TEXT,
    "costCenterCode" TEXT,
    "costCenterDesc" TEXT,
    "subject" TEXT,
    "dateJalali" TEXT,
    "cancelDateJalali" TEXT,
    "isCancelled" BOOLEAN NOT NULL DEFAULT false,
    "totalAmount" DECIMAL(18,2) NOT NULL,
    "invoiceAfterDiscount" DECIMAL(18,2) NOT NULL,
    "tax" DECIMAL(18,2) NOT NULL,
    "netReceivable" DECIMAL(18,2) NOT NULL,
    "totalReceived" DECIMAL(18,2) NOT NULL,
    "insuranceDeduction" DECIMAL(18,2) NOT NULL,
    "retentionDeduction" DECIMAL(18,2) NOT NULL,
    "advanceDeduction" DECIMAL(18,2) NOT NULL,
    "otherDeduction" DECIMAL(18,2) NOT NULL,
    "currency" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_invoice_rows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_ledger_entries" (
    "id" TEXT NOT NULL,
    "uploadId" TEXT NOT NULL,
    "accountCode" TEXT NOT NULL,
    "debit" DECIMAL(18,2) NOT NULL,
    "credit" DECIMAL(18,2) NOT NULL,
    "dateJalali" TEXT,
    "docNumber" TEXT,
    "journalNote" TEXT,
    "customerRaw" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sales_invoice_rows_uploadId_idx" ON "sales_invoice_rows"("uploadId");

-- CreateIndex
CREATE INDEX "sales_invoice_rows_caseCode_idx" ON "sales_invoice_rows"("caseCode");

-- CreateIndex
CREATE INDEX "sales_invoice_rows_customerRaw_idx" ON "sales_invoice_rows"("customerRaw");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_uploadId_idx" ON "financial_ledger_entries"("uploadId");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_accountCode_idx" ON "financial_ledger_entries"("accountCode");

-- AddForeignKey
ALTER TABLE "sales_invoice_rows" ADD CONSTRAINT "sales_invoice_rows_uploadId_fkey" FOREIGN KEY ("uploadId") REFERENCES "uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_ledger_entries" ADD CONSTRAINT "financial_ledger_entries_uploadId_fkey" FOREIGN KEY ("uploadId") REFERENCES "uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
