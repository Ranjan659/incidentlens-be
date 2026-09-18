import { Module } from '@nestjs/common';
import { CorrelationService } from './correlation.service';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';

@Module({
  imports: [IncidentsModule, IncidentEventsModule],
  providers: [CorrelationService],
  exports: [CorrelationService],
})
export class CorrelationModule {}