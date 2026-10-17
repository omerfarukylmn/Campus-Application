import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiDataResponse, type AuthUser, CurrentUser, Public } from '../../common/index.js';
import { requestOrigin } from '../media/request-origin.js';
import { DepartmentsService } from './departments.service.js';
import { DeleteAccountDto } from './dto/delete-account.dto.js';
import { DepartmentDto } from './dto/department.dto.js';
import { ProfileDto } from './dto/profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';

@ApiTags('profile')
@Controller('profile')
export class ProfileController {
  constructor(
    private readonly profile: ProfileService,
    private readonly departments: DepartmentsService,
  ) {}

  @Public()
  @Get('departments')
  @ApiOperation({ summary: 'Bölüm listesi (kayıt ve profil formu)' })
  @ApiDataResponse(DepartmentDto, { isArray: true })
  departmentList(): Promise<DepartmentDto[]> {
    return this.departments.findActive();
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi profilim' })
  @ApiDataResponse(ProfileDto)
  me(@CurrentUser() user: AuthUser): Promise<ProfileDto> {
    return this.profile.me(user.id);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Profilimi düzenle (ad, bölüm, sınıf, ilgi alanları, profil ve kapak fotoğrafı)',
  })
  @ApiDataResponse(ProfileDto)
  update(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProfileDto,
    @Req() req: Request,
  ): Promise<ProfileDto> {
    return this.profile.update(user.id, dto, requestOrigin(req));
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hesabımı sil (geri alınamaz)' })
  @ApiNoContentResponse()
  deleteAccount(@CurrentUser() user: AuthUser, @Body() _dto: DeleteAccountDto): Promise<void> {
    return this.profile.deleteAccount(user.id);
  }
}
