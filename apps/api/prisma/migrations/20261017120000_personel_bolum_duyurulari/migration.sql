-- Personel bölüm duyuruları: duyuruyu yazan kişi ve hedef bölüm

-- AlterTable
ALTER TABLE "announcements" ADD COLUMN     "author_id" UUID,
ADD COLUMN     "department_id" UUID;

-- CreateIndex
CREATE INDEX "announcements_department_id_published_at_idx" ON "announcements"("department_id", "published_at");

-- CreateIndex
CREATE INDEX "announcements_author_id_idx" ON "announcements"("author_id");

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
