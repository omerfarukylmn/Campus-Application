import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@kampus/shared';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Roles,
} from '../../common/index.js';
import { AuditLogDto, ListAuditLogsQueryDto } from './dto/audit-log.dto.js';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import { SetRolesDto, SuspendUserDto } from './dto/user-actions.dto.js';
import { UserAdminDto } from './dto/user-admin.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('admin/users')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/users')
export class UsersAdminController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Kullanıcılar (arama, rol ve durum filtresi)' })
  @ApiPaginatedResponse(UserAdminDto)
  findAll(@Query() query: ListUsersQueryDto): Promise<Paginated<UserAdminDto>> {
    return this.users.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Kullanıcı ayrıntısı' })
  @ApiDataResponse(UserAdminDto)
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<UserAdminDto> {
    return this.users.findOne(id);
  }

  @Put(':id/roles')
  @ApiOperation({ summary: 'Rolleri değiştir' })
  @ApiDataResponse(UserAdminDto)
  setRoles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetRolesDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<UserAdminDto> {
    return this.users.setRoles(id, dto.roles, actor.id);
  }

  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hesabı askıya al (gerekçe zorunlu)' })
  @ApiDataResponse(UserAdminDto)
  suspend(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuspendUserDto,
    @CurrentUser() actor: AuthUser,
  ): Promise<UserAdminDto> {
    return this.users.suspend(id, dto.reason, actor.id);
  }

  @Post(':id/unsuspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Askıyı kaldır' })
  @ApiDataResponse(UserAdminDto)
  unsuspend(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthUser,
  ): Promise<UserAdminDto> {
    return this.users.unsuspend(id, actor.id);
  }
}

@ApiTags('admin/audit-logs')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/audit-logs')
export class AuditLogsAdminController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'İşlem kayıtları (onay, silme, rol değişikliği ...)' })
  @ApiPaginatedResponse(AuditLogDto)
  findAll(@Query() query: ListAuditLogsQueryDto): Promise<Paginated<AuditLogDto>> {
    return this.users.auditLogs(query);
  }
}
