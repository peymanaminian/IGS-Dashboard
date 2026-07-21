-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'DEPARTMENT_MANAGER');

-- CreateEnum
CREATE TYPE "Department" AS ENUM ('SITE_OPERATIONS', 'COMPLIANCE_INSPECTION', 'MACHINERY_EQUIPMENT_INSPECTION', 'GOODS_SHIP_INSPECTION', 'SPECIAL_DEVELOPMENT');

-- CreateEnum
CREATE TYPE "Domain" AS ENUM ('REVENUE', 'RECEIVABLES', 'HR', 'COST', 'PERFORMANCE');

-- CreateEnum
CREATE TYPE "UploadStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "department" "Department",
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploads" (
    "id" TEXT NOT NULL,
    "domain" "Domain" NOT NULL,
    "fileType" TEXT,
    "originalName" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "status" "UploadStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "rowCount" INTEGER,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dashboard_snapshots" (
    "id" TEXT NOT NULL,
    "reportDateJalali" TEXT NOT NULL,
    "reportDate" TIMESTAMP(3) NOT NULL,
    "netReceivables" DECIMAL(18,2) NOT NULL,
    "totalSales" DECIMAL(18,2) NOT NULL,
    "receivablesToSales" DECIMAL(9,6) NOT NULL,
    "dso" DECIMAL(9,2),
    "liquidityRisk" DECIMAL(9,6),
    "customerConcentration" DECIMAL(9,6),
    "invoiceMatchRate" DECIMAL(9,6),
    "sourceUploadId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dashboard_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE INDEX "uploads_domain_status_idx" ON "uploads"("domain", "status");

-- CreateIndex
CREATE UNIQUE INDEX "dashboard_snapshots_reportDateJalali_key" ON "dashboard_snapshots"("reportDateJalali");

-- AddForeignKey
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
