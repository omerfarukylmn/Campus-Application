-- Revizyon 1: roller sadeleşti (4 rol + görevler), yorum cevapları, kampanya hatırlatma, etkinlik konumu.
-- Topluluk, işletme ve yurt yöneticiliği artık rol değil görev (community_managers, business_owners,
-- dorm_managers satırları aynen kalır). Eski rol satırları enum küçülmeden önce silinir.
DELETE FROM "user_roles" WHERE "role"::text IN ('GUEST', 'COMMUNITY_MANAGER', 'BUSINESS', 'DORM_MANAGER');
-- Yalnızca eski rollerden birine sahip olan hesap rolsüz kalmasın: öğrenci olur
INSERT INTO "user_roles" ("user_id", "role")
SELECT u."id", 'STUDENT' FROM "users" u
WHERE NOT EXISTS (SELECT 1 FROM "user_roles" r WHERE r."user_id" = u."id");

-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('STUDENT', 'MODERATOR', 'ADMIN', 'STAFF');
ALTER TABLE "user_roles" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
COMMIT;

-- AlterEnum
ALTER TYPE "TargetType" ADD VALUE 'REPLY';

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "place_id" UUID;

-- CreateTable
CREATE TABLE "comment_replies" (
    "id" UUID NOT NULL,
    "comment_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "edited_at" TIMESTAMP(3),
    "hidden_at" TIMESTAMP(3),
    "hidden_reason" TEXT,
    "hidden_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "comment_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_reminders" (
    "campaign_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "start_notified_at" TIMESTAMP(3),
    "end_notified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_reminders_pkey" PRIMARY KEY ("campaign_id","user_id")
);

-- CreateIndex
CREATE INDEX "events_place_id_idx" ON "events"("place_id");

-- CreateIndex
CREATE INDEX "comment_replies_comment_id_created_at_idx" ON "comment_replies"("comment_id", "created_at");

-- CreateIndex
CREATE INDEX "comment_replies_author_id_created_at_idx" ON "comment_replies"("author_id", "created_at");

-- CreateIndex
CREATE INDEX "campaign_reminders_user_id_idx" ON "campaign_reminders"("user_id");

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "places"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_replies" ADD CONSTRAINT "comment_replies_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_replies" ADD CONSTRAINT "comment_replies_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_reminders" ADD CONSTRAINT "campaign_reminders_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_reminders" ADD CONSTRAINT "campaign_reminders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
