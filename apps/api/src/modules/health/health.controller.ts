import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { ApiDataResponse, Public } from '../../common/index.js';

export class HealthDto {
  @ApiProperty({ example: 'ok' })
  status: 'ok';

  @ApiProperty({ format: 'date-time' })
  time: string;
}

/** Sunucu ayakta mı? Docker ve CI bu uç noktayı kullanır. Sahibi: Üye 2 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'Sağlık kontrolü' })
  @ApiDataResponse(HealthDto)
  check(): HealthDto {
    return { status: 'ok', time: new Date().toISOString() };
  }
}
