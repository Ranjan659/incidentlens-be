import { Module } from '@nestjs/common';
import { CorrelationService } from './correlation.service';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { MetricsModule } from 'src/metrics/metrics.module';

@Module({
  imports: [IncidentsModule, IncidentEventsModule, MetricsModule],
  providers: [CorrelationService],
  exports: [CorrelationService],
})
export class CorrelationModule {}