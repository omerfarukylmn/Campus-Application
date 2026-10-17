-- Yemekhane: öğünün kaynağı (panel ya da Üniversite Evi sitesi)

-- CreateEnum
CREATE TYPE "MenuSource" AS ENUM ('MANUAL', 'UNIEVI');

-- AlterTable
ALTER TABLE "meals" ADD COLUMN     "source" "MenuSource" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "synced_at" TIMESTAMP(3);

-- Daha önce Üniversite Evi'nden okunmuş günler (işlem kaydı: menu.sync) kaynağını alsın;
-- sonradan panelden değiştirilen gün elle girilmiş sayılır
UPDATE "meals" m SET "source" = 'UNIEVI', "synced_at" = s."at"
FROM (
  SELECT "target_id", MAX("created_at") AS "at" FROM "audit_logs"
  WHERE "action" = 'menu.sync' GROUP BY "target_id"
) s
WHERE m."date" = s."target_id"::date
  AND NOT EXISTS (
    SELECT 1 FROM "audit_logs" a
    WHERE a."target_type" = 'MENU_DAY' AND a."target_id" = s."target_id"
      AND a."action" <> 'menu.sync' AND a."created_at" > s."at"
  );
