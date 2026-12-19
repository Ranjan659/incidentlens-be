import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { IncidentEventsModule } from '../incident-events/incident-events.module';

@Module({
  imports: [IncidentEventsModule],
  controllers: [WebhooksController],
})
export class WebhooksModule {}
