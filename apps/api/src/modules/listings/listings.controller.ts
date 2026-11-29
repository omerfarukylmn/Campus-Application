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
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
  type AuthUser,
  CurrentUser,
  type Paginated,
  Public,
} from '../../common/index.js';
import { requestOrigin } from '../media/request-origin.js';
import { CreateListingDto, UpdateListingDto } from './dto/listing-input.dto.js';
import {
  ListingDto,
  ListingInterestDto,
  ListingSavedDto,
  ListingSummaryDto,
  ListListingsQueryDto,
  MyListingDto,
  MyListingsQueryDto,
} from './dto/listing.dto.js';
import { ListingsService } from './listings.service.js';

/** İlanlar. Sahibi: Üye 7 (sabit yollar :id'den önce) */
@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Yayındaki ilanlar (tür, arama, kaydettiklerim; yeni önce)' })
  @ApiPaginatedResponse(ListingSummaryDto)
  list(
    @Query() query: ListListingsQueryDto,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<Paginated<ListingSummaryDto>> {
    return this.listings.list(query, viewer);
  }

  @ApiBearerAuth()
  @Get('mine')
  @ApiOperation({
    summary: 'İlanlarım (active: yayında · closed: kapanan, süresi dolan, kaldırılan)',
  })
  @ApiPaginatedResponse(MyListingDto)
  mine(
    @Query() query: MyListingsQueryDto,
    @CurrentUser() viewer: AuthUser,
  ): Promise<Paginated<MyListingDto>> {
    return this.listings.mine(query, viewer);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'İlan ver (hemen yayınlanır, 30 gün yayında kalır)' })
  @ApiDataResponse(ListingDto, { status: 201 })
  create(
    @Body() dto: CreateListingDto,
    @CurrentUser() viewer: AuthUser,
    @Req() req: Request,
  ): Promise<ListingDto> {
    return this.listings.create(dto, viewer, requestOrigin(req));
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary:
      'İlan ayrıntısı (iletişim bilgisi yalnızca giriş yapanlara; açış görüntülenmeyi artırır)',
  })
  @ApiDataResponse(ListingDto)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer?: AuthUser,
  ): Promise<ListingDto> {
    return this.listings.findOne(id, viewer);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'İlanı düzenle (sahibi)' })
  @ApiDataResponse(ListingDto)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateListingDto,
    @CurrentUser() viewer: AuthUser,
    @Req() req: Request,
  ): Promise<ListingDto> {
    return this.listings.update(id, dto, viewer, requestOrigin(req));
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'İlanı sil (sahibi)' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() viewer: AuthUser): Promise<void> {
    return this.listings.remove(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/close')
  @ApiOperation({ summary: 'Kapat: satıldı / ev arkadaşı bulundu / sahibine ulaştı (sahibi)' })
  @ApiDataResponse(MyListingDto, { status: 201 })
  close(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<MyListingDto> {
    return this.listings.close(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/republish')
  @ApiOperation({ summary: 'Kapanan ya da süresi dolan ilanı 30 gün daha yayınla (sahibi)' })
  @ApiDataResponse(MyListingDto, { status: 201 })
  republish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<MyListingDto> {
    return this.listings.republish(id, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/save')
  @ApiOperation({ summary: 'İlanı kaydet' })
  @ApiDataResponse(ListingSavedDto, { status: 201 })
  save(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<ListingSavedDto> {
    return this.listings.setSaved(id, true, viewer);
  }

  @ApiBearerAuth()
  @Delete(':id/save')
  @ApiOperation({ summary: 'Kaydı kaldır' })
  @ApiDataResponse(ListingSavedDto)
  unsave(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<ListingSavedDto> {
    return this.listings.setSaved(id, false, viewer);
  }

  @ApiBearerAuth()
  @Post(':id/interest')
  @ApiOperation({
    summary: 'İletişim butonuna basıldı: ilan sahibine (kişi başına bir kez) bildirim gider',
  })
  @ApiDataResponse(ListingInterestDto, { status: 201 })
  interest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser,
  ): Promise<ListingInterestDto> {
    return this.listings.interest(id, viewer);
  }
}
