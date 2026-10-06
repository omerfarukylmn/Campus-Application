import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';
import { DishDto, MenuWeekDto, WeekQueryDto } from './dto/menu.dto.js';
import { MenuService } from './menu.service.js';

/** Yemekhane menüsü (herkese açık). Sahibi: Üye 5 */
@ApiTags('menu')
@Public()
@Controller('menu')
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get('week')
  @ApiOperation({ summary: 'Haftalık menü (pazartesi–pazar), fiyatlar ve yemek puanları' })
  @ApiDataResponse(MenuWeekDto)
  week(@Query() query: WeekQueryDto): Promise<MenuWeekDto> {
    return this.menu.week(query.date);
  }

  @Get('dishes/:id')
  @ApiOperation({ summary: 'Yemek: kalori, en son ve sıradaki çıkış günü' })
  @ApiDataResponse(DishDto)
  dish(@Param('id', ParseUUIDPipe) id: string): Promise<DishDto> {
    return this.menu.dish(id);
  }
}
