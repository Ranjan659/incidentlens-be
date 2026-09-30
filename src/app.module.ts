import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.validation';
import { PrismaModule } from './prisma/prisma.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { UsersModule } from './users/users.module';
import { IncidentsModule } from './incidents/incidents.module';
import { IncidentEventsModule } from './incident-events/incident-events.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { CorrelationModule } from './correlation/correlation.module';
import { AiModule } from './ai/ai.module';
import { MetricsModule } from './metrics/metrics.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { NotificationsModule } from './notification/notification.module';
import { PostMortemModule } from './post-mortem/psot-mortem.module';
import { AnomalyModule } from './anomaly/anomaly.module';
import { CustomPrometheusModule } from './prometheus/prometheus.module';
import { WarroomModule } from './warroom/warroom.module';
import { IpfsModule } from './ipfs/ipfs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config: Record<string, unknown>) => {
        const parsed = envSchema.safeParse(config);
        if (!parsed.success) {
          console.error('❌ Invalid environment variables:');
          console.error(parsed.error.flatten().fieldErrors);
          throw new Error(
            'Environment validation failed. Check your .env file.',
          );
        }
        return parsed.data;
      },
    }),
    PrismaModule,
    OrganizationsModule,
    UsersModule,
    IncidentsModule,
    IncidentEventsModule,
    TelemetryModule,
    CorrelationModule,
    AiModule,
    MetricsModule,
    WebhooksModule,
    NotificationsModule,
    PostMortemModule,
    AnomalyModule,
    CustomPrometheusModule,
    WarroomModule,
    IpfsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
