import { Module } from '@nestjs/common';
import { PostMortemController } from './post-mortem.controller';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [IncidentsModule, IncidentEventsModule, AiModule],
  controllers: [PostMortemController],
})
export class PostMortemModule {}
