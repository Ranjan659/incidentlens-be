import { Module } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { MetricsQueryService } from './metrics-query.service';

@Module({
  providers: [MetricsService, MetricsQueryService],
  exports: [MetricsService, MetricsQueryService],
})
export class MetricsModule {}