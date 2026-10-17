import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';
import { DishDto, MenuWeekDto, WeekQueryDto } from './dto/menu.dto.js';
import { MenuSyncService } from './menu-sync.service.js';
import { MenuService } from './menu.service.js';

/** Yemekhane menüsü (herkese açık). Sahibi: Üye 5 */
@ApiTags('menu')
@Public()
@Controller('menu')
export class MenuController {
  constructor(
    private readonly menu: MenuService,
    private readonly sync: MenuSyncService,
  ) {}

  @Get('week')
  @ApiOperation({
    summary: 'Haftalık menü (pazartesi–pazar), fiyatlar, yemek puanları ve menünün kaynağı',
  })
  @ApiDataResponse(MenuWeekDto)
  async week(@Query() query: WeekQueryDto): Promise<MenuWeekDto> {
    if (query.refresh) await this.sync.refreshIfStale(query.date);
    return this.menu.week(query.date);
  }

  @Get('dishes/:id')
  @ApiOperation({ summary: 'Yemek: kalori, en son ve sıradaki çıkış günü' })
  @ApiDataResponse(DishDto)
  dish(@Param('id', ParseUUIDPipe) id: string): Promise<DishDto> {
    return this.menu.dish(id);
  }
}
