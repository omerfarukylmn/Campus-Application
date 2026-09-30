import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';

/** health modülü — Sahibi: Üye 2 */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}
