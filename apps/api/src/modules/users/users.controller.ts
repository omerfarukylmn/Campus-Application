import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, type AuthUser, CurrentUser } from '../../common/index.js';
import { PublicProfileDto } from './dto/public-profile.dto.js';
import { UsersService } from './users.service.js';

/** Uygulamada başka bir kullanıcının profil sayfası (giriş gerekir). Sahibi: Üye 2 */
@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Kullanıcının profil sayfası (e-posta gibi kişisel bilgiler olmadan)' })
  @ApiDataResponse(PublicProfileDto)
  profile(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<PublicProfileDto> {
    return this.users.publicProfile(id, viewer.id);
  }
}
