import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  PaginationQueryDto,
  Roles,
} from '../../common/index.js';
import { CreateLinkDto } from './dto/create-link.dto.js';
import { LinkDto } from './dto/link.dto.js';
import { UpdateLinkDto } from './dto/update-link.dto.js';
import { LinksService } from './links.service.js';

/** ÖRNEK ADMIN CONTROLLER: /api/v1/admin/<modul> altında, rol kontrolü sınıf düzeyinde. */
@ApiTags('admin/links')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/links')
export class LinksAdminController {
  constructor(private readonly links: LinksService) {}

  @Get()
  @ApiOperation({ summary: 'Tüm linkler (sayfalı)' })
  @ApiPaginatedResponse(LinkDto)
  findAll(@Query() query: PaginationQueryDto): Promise<Paginated<LinkDto>> {
    return this.links.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Link ekle' })
  @ApiDataResponse(LinkDto, { status: HttpStatus.CREATED })
  create(@Body() dto: CreateLinkDto, @CurrentUser() user: AuthUser): Promise<LinkDto> {
    return this.links.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Link güncelle' })
  @ApiDataResponse(LinkDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLinkDto,
    @CurrentUser() user: AuthUser,
  ): Promise<LinkDto> {
    return this.links.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Link sil' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.links.remove(id, user.id);
  }
}
