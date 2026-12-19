import { Controller, Get, Query } from '@nestjs/common';
import { MetricsQueryService } from './metrics-query.service';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsQueryService: MetricsQueryService) {}

  @Get('latency')
  async getLatencyPercentiles(
    @Query('organizationId') organizationId: string,
    @Query('service') service?: string,
    @Query('minutes') minutes?: string,
  ) {
    const endTime = new Date();
    const startTime = new Date(
      endTime.getTime() - parseInt(minutes || '5') * 60 * 1000,
    );

    const labels = service ? { service } : undefined;

    return this.metricsQueryService.calculatePercentiles({
      metricName: 'http.request.duration',
      organizationId,
      startTime,
      endTime,
      labels,
    });
  }

  @Get('error-rate')
  async getErrorRate(
    @Query('organizationId') organizationId: string,
    @Query('service') service?: string,
    @Query('minutes') minutes?: string,
  ) {
    const endTime = new Date();
    const startTime = new Date(
      endTime.getTime() - parseInt(minutes || '5') * 60 * 1000,
    );

    const labels = service ? { service } : undefined;

    return this.metricsQueryService.calculateErrorRate({
      organizationId,
      startTime,
      endTime,
      labels,
    });
  }

  @Get('request-rate')
  async getRequestRate(
    @Query('organizationId') organizationId: string,
    @Query('service') service?: string,
    @Query('minutes') minutes?: string,
  ) {
    const endTime = new Date();
    const startTime = new Date(
      endTime.getTime() - parseInt(minutes || '5') * 60 * 1000,
    );

    const labels = service ? { service } : undefined;

    return this.metricsQueryService.calculateRequestRate({
      organizationId,
      startTime,
      endTime,
      labels,
    });
  }

  @Get('time-series')
  async getTimeSeries(
    @Query('organizationId') organizationId: string,
    @Query('metricName') metricName: string,
    @Query('service') service?: string,
    @Query('minutes') minutes?: string,
    @Query('bucketSize') bucketSize?: string,
  ) {
    const endTime = new Date();
    const startTime = new Date(
      endTime.getTime() - parseInt(minutes || '60') * 60 * 1000,
    );

    const labels = service ? { service } : undefined;

    return this.metricsQueryService.getTimeBucketedData({
      metricName,
      organizationId,
      startTime,
      endTime,
      bucketSizeMinutes: parseInt(bucketSize || '5'),
      labels,
    });
  }
}
