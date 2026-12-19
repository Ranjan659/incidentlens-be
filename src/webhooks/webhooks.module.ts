import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { IncidentsModule } from '../incidents/incidents.module';

@Module({
  imports: [IncidentsModule, IncidentEventsModule],
  controllers: [WebhooksController],
})
export class WebhooksModule {}
