import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';
import { AcademicCalendarService } from './academic-calendar.service.js';
import { AcademicCalendarQueryDto } from './dto/academic-event-input.dto.js';
import { AcademicCalendarDto } from './dto/academic-event.dto.js';

@ApiTags('academic-calendar')
@Controller('academic-calendar')
export class AcademicCalendarController {
  constructor(private readonly calendar: AcademicCalendarService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Akademik takvim (ders dönemleri, sınavlar, kayıt tarihleri, tatiller)',
  })
  @ApiDataResponse(AcademicCalendarDto)
  find(@Query() query: AcademicCalendarQueryDto): Promise<AcademicCalendarDto> {
    return this.calendar.calendar(query.year);
  }
}
