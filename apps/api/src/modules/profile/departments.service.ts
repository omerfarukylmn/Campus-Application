import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AppException,
  AuditService,
  Paginated,
  type PaginationQueryDto,
  toOrderBy,
} from '../../common/index.js';
import type { Department } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreateDepartmentDto,
  type DepartmentDto,
  toDepartmentDto,
  type UpdateDepartmentDto,
} from './dto/department.dto.js';
import { ProfileErrorCode } from './profile.errors.js';

const SORTABLE_FIELDS = ['name', 'faculty', 'sortOrder', 'createdAt'] as const;
const TURKISH = new Intl.Collator('tr');

/** Bölüm listesi: kayıt formu için herkese açık, düzenleme admin panelinde. Sahibi: Üye 2 */
@Injectable()
export class DepartmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Seçim listesi için Türkçe alfabeyle (Ç, İ, Ş doğru yerde) ada göre sıralı */
  async findActive(): Promise<DepartmentDto[]> {
    const departments = await this.prisma.department.findMany({ where: { isActive: true } });
    return departments.sort((a, b) => TURKISH.compare(a.name, b.name)).map(toDepartmentDto);
  }

  async findAll(query: PaginationQueryDto): Promise<Paginated<DepartmentDto>> {
    const orderBy = toOrderBy(query.sort, SORTABLE_FIELDS, { faculty: 'asc' });
    const [departments, total] = await Promise.all([
      this.prisma.department.findMany({ orderBy, skip: query.skip, take: query.limit }),
      this.prisma.department.count(),
    ]);
    return Paginated.of(departments.map(toDepartmentDto), total, query);
  }

  async create(dto: CreateDepartmentDto, actorId: string): Promise<DepartmentDto> {
    await this.assertNameFree(dto.name);
    const department = await this.prisma.department.create({ data: dto });
    await this.audit.log({
      actorId,
      action: 'profile.department.create',
      targetType: 'DEPARTMENT',
      targetId: department.id,
    });
    return toDepartmentDto(department);
  }

  async update(id: string, dto: UpdateDepartmentDto, actorId: string): Promise<DepartmentDto> {
    await this.getOrThrow(id);
    if (dto.name) await this.assertNameFree(dto.name, id);
    const department = await this.prisma.department.update({ where: { id }, data: dto });
    await this.audit.log({
      actorId,
      action: 'profile.department.update',
      targetType: 'DEPARTMENT',
      targetId: id,
    });
    return toDepartmentDto(department);
  }

  /** Öğrencisi olan bölüm silinmez; pasife alınması istenir */
  async remove(id: string, actorId: string): Promise<void> {
    await this.getOrThrow(id);
    const inUse = await this.prisma.profile.count({ where: { departmentId: id } });
    if (inUse > 0) {
      throw new AppException(
        ProfileErrorCode.DEPARTMENT_IN_USE,
        `Bu bölümde ${inUse} öğrenci var. Silmek yerine pasife alın.`,
        HttpStatus.CONFLICT,
      );
    }
    await this.prisma.department.delete({ where: { id } });
    await this.audit.log({
      actorId,
      action: 'profile.department.delete',
      targetType: 'DEPARTMENT',
      targetId: id,
    });
  }

  private async assertNameFree(name: string, exceptId?: string): Promise<void> {
    const existing = await this.prisma.department.findUnique({ where: { name } });
    if (existing && existing.id !== exceptId) {
      throw new AppException(
        ProfileErrorCode.DEPARTMENT_NAME_TAKEN,
        'Bu adla bir bölüm zaten var.',
        HttpStatus.CONFLICT,
      );
    }
  }

  private async getOrThrow(id: string): Promise<Department> {
    const department = await this.prisma.department.findUnique({ where: { id } });
    if (!department) {
      throw new AppException(
        ProfileErrorCode.DEPARTMENT_NOT_FOUND,
        'Bölüm bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return department;
  }
}
