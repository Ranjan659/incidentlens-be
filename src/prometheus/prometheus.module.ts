import { Module } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { PrometheusController } from './prometheus.controller';
import { PrometheusService } from './prometheus.service';

@Module({
  imports: [
    PrometheusModule.register({
      defaultMetrics: {
        enabled: true, // Automatically tracks HTTP requests, event loop lag, etc.
      },
      path: '/metrics', // The endpoint Prometheus will scrape
    }),
  ],
  controllers: [PrometheusController],
  providers: [PrometheusService],
  exports: [PrometheusService],
})
export class CustomPrometheusModule {}
