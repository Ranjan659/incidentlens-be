import { Module } from '@nestjs/common';
import { IncidentEventsService } from './incident-events.service';
import { IncidentEventsController } from './incident-events.controller';

@Module({
  controllers: [IncidentEventsController],
  providers: [IncidentEventsService],
  exports: [IncidentEventsService],
})
export class IncidentEventsModule {}
