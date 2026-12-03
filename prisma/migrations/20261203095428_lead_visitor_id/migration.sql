-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "visitorId" TEXT;

-- CreateIndex
CREATE INDEX "leads_visitorId_idx" ON "leads"("visitorId");
