import { ApiProperty } from '@nestjs/swagger';
import type { Prisma } from '../../../generated/prisma/client.js';

export const attendeeInclude = {
  user: {
    select: {
      id: true,
      fullName: true,
      profile: {
        select: { classYear: true, avatarUrl: true, department: { select: { name: true } } },
      },
    },
  },
} satisfies Prisma.EventAttendeeInclude;

export type AttendeeRecord = Prisma.EventAttendeeGetPayload<{ include: typeof attendeeInclude }>;

export class AttendeeDto {
  @ApiProperty({ format: 'uuid' })
  userId: string;

  @ApiProperty({ example: 'Zeynep Kara' })
  fullName: string;

  @ApiProperty({ type: String, nullable: true, description: 'Profil fotoğrafı' })
  avatarUrl: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Bilgisayar Mühendisliği' })
  departmentName: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'YEAR_2' })
  classYear: string | null;

  @ApiProperty({ description: 'Yoklamada geldi olarak işaretlendi' })
  checkedIn: boolean;

  @ApiProperty({ format: 'date-time' })
  joinedAt: string;
}

export function toAttendeeDto(row: AttendeeRecord): AttendeeDto {
  return {
    userId: row.user.id,
    fullName: row.user.fullName,
    avatarUrl: row.user.profile?.avatarUrl ?? null,
    departmentName: row.user.profile?.department?.name ?? null,
    classYear: row.user.profile?.classYear ?? null,
    checkedIn: row.checkedInAt !== null,
    joinedAt: row.createdAt.toISOString(),
  };
}
