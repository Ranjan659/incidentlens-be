import { Module } from '@nestjs/common';
import { CorrelationService } from './correlation.service';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { MetricsModule } from 'src/metrics/metrics.module';
import { CustomPrometheusModule } from '../prometheus/prometheus.module';

@Module({
  imports: [
    IncidentsModule,
    IncidentEventsModule,
    MetricsModule,
    CustomPrometheusModule,
  ],
  providers: [CorrelationService],
  exports: [CorrelationService],
})
export class CorrelationModule {}
