-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "discounts" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "transit" TEXT;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "spotsLeft" INTEGER;

-- CreateTable
CREATE TABLE "SpotAlert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "SpotAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SpotAlert_sentAt_startsAt_idx" ON "SpotAlert"("sentAt", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "SpotAlert_userId_activityId_startsAt_key" ON "SpotAlert"("userId", "activityId", "startsAt");

-- AddForeignKey
ALTER TABLE "SpotAlert" ADD CONSTRAINT "SpotAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
