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
import { DepartmentsService } from './departments.service.js';
import { CreateDepartmentDto, DepartmentDto, UpdateDepartmentDto } from './dto/department.dto.js';

@ApiTags('admin/departments')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/departments')
export class DepartmentsAdminController {
  constructor(private readonly departments: DepartmentsService) {}

  @Get()
  @ApiOperation({ summary: 'Tüm bölümler (pasifler dahil)' })
  @ApiPaginatedResponse(DepartmentDto)
  findAll(@Query() query: PaginationQueryDto): Promise<Paginated<DepartmentDto>> {
    return this.departments.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Bölüm ekle' })
  @ApiDataResponse(DepartmentDto, { status: HttpStatus.CREATED })
  create(@Body() dto: CreateDepartmentDto, @CurrentUser() user: AuthUser): Promise<DepartmentDto> {
    return this.departments.create(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Bölüm güncelle / pasife al' })
  @ApiDataResponse(DepartmentDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDepartmentDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DepartmentDto> {
    return this.departments.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Bölüm sil (öğrencisi yoksa)' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.departments.remove(id, user.id);
  }
}
