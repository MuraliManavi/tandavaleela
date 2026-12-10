-- CreateTable
CREATE TABLE "MediaStudent" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "mediaAssetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaStudent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MediaStudent_mediaAssetId_idx" ON "MediaStudent"("mediaAssetId");

-- CreateIndex
CREATE UNIQUE INDEX "MediaStudent_studentId_mediaAssetId_key" ON "MediaStudent"("studentId", "mediaAssetId");

-- AddForeignKey
ALTER TABLE "MediaStudent" ADD CONSTRAINT "MediaStudent_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaStudent" ADD CONSTRAINT "MediaStudent_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
