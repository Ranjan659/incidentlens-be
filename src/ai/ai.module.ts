import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';

@Module({
  imports: [IncidentsModule, IncidentEventsModule],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}