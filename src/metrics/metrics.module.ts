import { Module } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { MetricsQueryService } from './metrics-query.service';
import { MetricsController } from './metrics.controller';

@Module({
  controllers: [MetricsController],
  providers: [MetricsService, MetricsQueryService],
  exports: [MetricsService, MetricsQueryService],
})
export class MetricsModule {}
