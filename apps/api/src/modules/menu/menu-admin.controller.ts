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
import {
  CopyWeekDto,
  CreateDishDto,
  DishAdminDto,
  ImportMenuDto,
  ImportResultDto,
  MenuSyncResultDto,
  ListDishesQueryDto,
  MenuSettingsDto,
  SaveMenuDayDto,
  UpdateDishDto,
  UpdateMenuSettingsDto,
} from './dto/menu-admin.dto.js';
import { DateParamDto, MenuDayDto, MenuWeekDto, WeekQueryDto } from './dto/menu.dto.js';
import { MenuAdminService } from './menu-admin.service.js';
import { MenuSyncService } from './menu-sync.service.js';
import { MenuService } from './menu.service.js';

/** Panel → Yemekhane menüsü. Yalnızca admin (SKS). */
@ApiTags('admin/menu')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/menu')
export class MenuAdminController {
  constructor(
    private readonly menu: MenuService,
    private readonly admin: MenuAdminService,
    private readonly unievi: MenuSyncService,
  ) {}

  @Get('week')
  @ApiOperation({ summary: 'Düzenlenecek hafta' })
  @ApiDataResponse(MenuWeekDto)
  week(@Query() query: WeekQueryDto): Promise<MenuWeekDto> {
    return this.menu.week(query.date);
  }

  @Put('days/:date')
  @ApiOperation({ summary: 'Günün menüsünü kaydet (veya kapalı işaretle)' })
  @ApiDataResponse(MenuDayDto)
  saveDay(
    @Param() params: DateParamDto,
    @Body() dto: SaveMenuDayDto,
    @CurrentUser() user: AuthUser,
  ): Promise<MenuDayDto> {
    return this.admin.saveDay(params.date, dto, user.id);
  }

  @Post('copy-week')
  @ApiOperation({ summary: 'Bir haftanın menüsünü başka haftaya kopyala' })
  @ApiDataResponse(MenuWeekDto, { status: 201 })
  copyWeek(@Body() dto: CopyWeekDto, @CurrentUser() user: AuthUser): Promise<MenuWeekDto> {
    return this.admin.copyWeek(dto.from, dto.to, user.id);
  }

  @Post('import')
  @ApiOperation({ summary: 'CSV ile menü yükle (tarih;öğün;yemek1;yemek2;…)' })
  @ApiDataResponse(ImportResultDto, { status: 201 })
  importCsv(@Body() dto: ImportMenuDto, @CurrentUser() user: AuthUser): Promise<ImportResultDto> {
    return this.admin.importCsv(dto.csv, user.id);
  }

  @Post('sync')
  @ApiOperation({
    summary: "Üniversite Evi'nden haftalık menüyü hemen çek (her gün öğle ve akşama aynı yazılır)",
  })
  @ApiDataResponse(MenuSyncResultDto, { status: 201 })
  sync(): Promise<MenuSyncResultDto> {
    return this.unievi.sync();
  }

  @Get('dishes')
  @ApiOperation({ summary: 'Yemek kataloğu' })
  @ApiPaginatedResponse(DishAdminDto)
  dishes(@Query() query: ListDishesQueryDto): Promise<Paginated<DishAdminDto>> {
    return this.admin.listDishes(query);
  }

  @Post('dishes')
  @ApiOperation({ summary: 'Yemek ekle' })
  @ApiDataResponse(DishAdminDto, { status: 201 })
  createDish(@Body() dto: CreateDishDto, @CurrentUser() user: AuthUser): Promise<DishAdminDto> {
    return this.admin.createDish(dto, user.id);
  }

  @Patch('dishes/:id')
  @ApiOperation({ summary: 'Yemeği düzenle' })
  @ApiDataResponse(DishAdminDto)
  updateDish(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDishDto,
    @CurrentUser() user: AuthUser,
  ): Promise<DishAdminDto> {
    return this.admin.updateDish(id, dto, user.id);
  }

  @Delete('dishes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yemeği katalogdan kaldır (gelecek menüde yoksa)' })
  removeDish(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.admin.removeDish(id, user.id);
  }

  @Get('settings')
  @ApiOperation({ summary: 'Fiyatlar ve öğün saatleri' })
  @ApiDataResponse(MenuSettingsDto)
  settings(): Promise<MenuSettingsDto> {
    return this.menu.settings();
  }

  @Put('settings')
  @ApiOperation({ summary: 'Fiyatları ve öğün saatlerini güncelle' })
  @ApiDataResponse(MenuSettingsDto)
  updateSettings(
    @Body() dto: UpdateMenuSettingsDto,
    @CurrentUser() user: AuthUser,
  ): Promise<MenuSettingsDto> {
    return this.admin.updateSettings(dto, user.id);
  }
}
