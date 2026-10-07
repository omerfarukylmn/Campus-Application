-- CreateEnum
CREATE TYPE "AnnouncementFeedKind" AS ENUM ('DEPARTMENT', 'UNIVERSITY');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'STAFF';

-- AlterTable
ALTER TABLE "departments" ADD COLUMN     "website_url" TEXT;

-- AlterTable
ALTER TABLE "links" ADD COLUMN     "android_url" TEXT,
ADD COLUMN     "ios_url" TEXT;

-- CreateTable
CREATE TABLE "announcement_feeds" (
    "key" TEXT NOT NULL,
    "kind" "AnnouncementFeedKind" NOT NULL,
    "url" TEXT NOT NULL,
    "last_synced_at" TIMESTAMP(3),
    "last_success_at" TIMESTAMP(3),
    "last_error" TEXT,
    "last_requested_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "announcement_feeds_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "external_announcements" (
    "id" UUID NOT NULL,
    "feed_key" TEXT NOT NULL,
    "source_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "image_url" TEXT,
    "published_at" TIMESTAMP(3) NOT NULL,
    "body" TEXT,
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "detail_fetched_at" TIMESTAMP(3),
    "search_text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "external_announcements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "external_announcements_feed_key_published_at_idx" ON "external_announcements"("feed_key", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "external_announcements_feed_key_source_id_key" ON "external_announcements"("feed_key", "source_id");

-- AddForeignKey
ALTER TABLE "external_announcements" ADD CONSTRAINT "external_announcements_feed_key_fkey" FOREIGN KEY ("feed_key") REFERENCES "announcement_feeds"("key") ON DELETE CASCADE ON UPDATE CASCADE;
