-- CreateEnum
CREATE TYPE "DormType" AS ENUM ('KYK', 'PRIVATE');

-- CreateEnum
CREATE TYPE "DormGender" AS ENUM ('FEMALE', 'MALE');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'DORM_MANAGER';

-- CreateTable
CREATE TABLE "dorms" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DormType" NOT NULL,
    "gender" "DormGender" NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "address" TEXT,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "capacity" INTEGER,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "kyk_tier" INTEGER,
    "price_note" TEXT,
    "price_source" TEXT,
    "prices_updated_at" TIMESTAMP(3),
    "has_vacancy" BOOLEAN,
    "place_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "search_text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "dorms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dorm_rooms" (
    "id" UUID NOT NULL,
    "dorm_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "capacity" INTEGER,
    "price_kurus" INTEGER,
    "is_available" BOOLEAN,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "dorm_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dorm_managers" (
    "dorm_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dorm_managers_pkey" PRIMARY KEY ("dorm_id","user_id")
);

-- CreateTable
CREATE TABLE "dorm_revisions" (
    "id" UUID NOT NULL,
    "dorm_id" UUID NOT NULL,
    "author_id" UUID,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "changes" JSONB NOT NULL,
    "reject_reason" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dorm_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_dorms" (
    "user_id" UUID NOT NULL,
    "dorm_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_dorms_pkey" PRIMARY KEY ("user_id","dorm_id")
);

-- CreateTable
CREATE TABLE "kyk_tariff" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "tiers" JSONB NOT NULL,
    "period" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "is_official" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT NOT NULL DEFAULT '',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kyk_tariff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dorms_name_key" ON "dorms"("name");

-- CreateIndex
CREATE UNIQUE INDEX "dorms_place_id_key" ON "dorms"("place_id");

-- CreateIndex
CREATE INDEX "dorms_deleted_at_is_active_type_idx" ON "dorms"("deleted_at", "is_active", "type");

-- CreateIndex
CREATE INDEX "dorm_rooms_dorm_id_sort_order_idx" ON "dorm_rooms"("dorm_id", "sort_order");

-- CreateIndex
CREATE INDEX "dorm_managers_user_id_idx" ON "dorm_managers"("user_id");

-- CreateIndex
CREATE INDEX "dorm_revisions_status_created_at_idx" ON "dorm_revisions"("status", "created_at");

-- CreateIndex
CREATE INDEX "dorm_revisions_dorm_id_created_at_idx" ON "dorm_revisions"("dorm_id", "created_at");

-- CreateIndex
CREATE INDEX "saved_dorms_dorm_id_idx" ON "saved_dorms"("dorm_id");

-- AddForeignKey
ALTER TABLE "dorm_rooms" ADD CONSTRAINT "dorm_rooms_dorm_id_fkey" FOREIGN KEY ("dorm_id") REFERENCES "dorms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dorm_managers" ADD CONSTRAINT "dorm_managers_dorm_id_fkey" FOREIGN KEY ("dorm_id") REFERENCES "dorms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dorm_managers" ADD CONSTRAINT "dorm_managers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dorm_revisions" ADD CONSTRAINT "dorm_revisions_dorm_id_fkey" FOREIGN KEY ("dorm_id") REFERENCES "dorms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dorm_revisions" ADD CONSTRAINT "dorm_revisions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_dorms" ADD CONSTRAINT "saved_dorms_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_dorms" ADD CONSTRAINT "saved_dorms_dorm_id_fkey" FOREIGN KEY ("dorm_id") REFERENCES "dorms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
