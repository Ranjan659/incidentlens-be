import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AnomalyDetectionService } from './anomaly-detection.service';
import { MetricsModule } from '../metrics/metrics.module';
import { IncidentsModule } from '../incidents/incidents.module';
import { IncidentEventsModule } from '../incident-events/incident-events.module';
import { NotificationsModule } from '../notification/notification.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    MetricsModule,
    IncidentsModule,
    IncidentEventsModule,
    NotificationsModule,
  ],
  providers: [AnomalyDetectionService],
})
export class AnomalyModule {}
