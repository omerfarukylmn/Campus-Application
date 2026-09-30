import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AppException,
  AuditService,
  Paginated,
  type PaginationQueryDto,
  toOrderBy,
} from '../../common/index.js';
import type { Link } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateLinkDto } from './dto/create-link.dto.js';
import { type LinkDto, toLinkDto } from './dto/link.dto.js';
import type { UpdateLinkDto } from './dto/update-link.dto.js';
import { LinksErrorCode } from './links.errors.js';

const SORTABLE_FIELDS = ['title', 'sortOrder', 'createdAt'] as const;

/**
 * ÖRNEK SERVİS — tüm modüller bu kalıbı izler:
 * iş mantığı serviste, veritabanına yalnızca PrismaService ile erişim, dışarıya DTO,
 * bulunamayan kayıtta AppException, kritik işlemlerde AuditService.
 */
@Injectable()
export class LinksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Mobil anasayfada gösterilen aktif linkler. */
  async findActive(): Promise<LinkDto[]> {
    const links = await this.prisma.link.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
    return links.map(toLinkDto);
  }

  /** Admin paneli listesi: sayfalı, pasif linkler dahil. */
  async findAll(query: PaginationQueryDto): Promise<Paginated<LinkDto>> {
    const orderBy = toOrderBy(query.sort, SORTABLE_FIELDS, { sortOrder: 'asc' });
    const [links, total] = await Promise.all([
      this.prisma.link.findMany({ orderBy, skip: query.skip, take: query.limit }),
      this.prisma.link.count(),
    ]);
    return Paginated.of(links.map(toLinkDto), total, query);
  }

  async create(dto: CreateLinkDto, actorId: string): Promise<LinkDto> {
    const link = await this.prisma.link.create({ data: dto });
    await this.audit.log({
      actorId,
      action: 'links.create',
      targetType: 'LINK',
      targetId: link.id,
    });
    return toLinkDto(link);
  }

  async update(id: string, dto: UpdateLinkDto, actorId: string): Promise<LinkDto> {
    await this.getOrThrow(id);
    const link = await this.prisma.link.update({ where: { id }, data: dto });
    await this.audit.log({ actorId, action: 'links.update', targetType: 'LINK', targetId: id });
    return toLinkDto(link);
  }

  async remove(id: string, actorId: string): Promise<void> {
    await this.getOrThrow(id);
    await this.prisma.link.delete({ where: { id } });
    await this.audit.log({ actorId, action: 'links.delete', targetType: 'LINK', targetId: id });
  }

  private async getOrThrow(id: string): Promise<Link> {
    const link = await this.prisma.link.findUnique({ where: { id } });
    if (!link) {
      throw new AppException(
        LinksErrorCode.LINK_NOT_FOUND,
        'Link bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    return link;
  }
}
