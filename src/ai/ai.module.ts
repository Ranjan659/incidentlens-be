import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { AiController } from './ai.controller';
import { MetricsModule } from 'src/metrics/metrics.module';

@Module({
  imports: [IncidentsModule, IncidentEventsModule, MetricsModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}