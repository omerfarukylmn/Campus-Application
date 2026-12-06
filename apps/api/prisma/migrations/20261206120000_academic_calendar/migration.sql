-- Akademik takvim: ders dönemleri, sınavlar, kayıt tarihleri ve resmi tatiller.
-- Fırat Üniversitesi 2026-2027 takvimi seed ile yüklenir (pnpm --filter api db:seed).

-- CreateEnum
CREATE TYPE "AcademicEventKind" AS ENUM ('TERM', 'REGISTRATION', 'ADD_DROP', 'MIDTERM', 'MAKEUP', 'FINAL', 'RESIT', 'SINGLE_COURSE', 'HOLIDAY', 'OTHER');

-- CreateEnum
CREATE TYPE "AcademicTerm" AS ENUM ('FALL', 'SPRING', 'SUMMER');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ACADEMIC';

-- CreateTable
CREATE TABLE "academic_events" (
    "id" UUID NOT NULL,
    "academic_year" TEXT NOT NULL,
    "term" "AcademicTerm",
    "kind" "AcademicEventKind" NOT NULL,
    "title" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "estimated" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "reminder_sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "academic_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "academic_events_start_date_idx" ON "academic_events"("start_date");

-- CreateIndex
CREATE INDEX "academic_events_academic_year_idx" ON "academic_events"("academic_year");
