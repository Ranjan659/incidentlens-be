import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { AiController } from './ai.controller';

@Module({
  imports: [IncidentsModule, IncidentEventsModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}