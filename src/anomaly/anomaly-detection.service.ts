import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MetricsQueryService } from '../metrics/metrics-query.service'; // Fixed path
import { IncidentsService } from '../incidents/incidents.service';
import { IncidentEventsService } from '../incident-events/incident-events.service';
import { SlackService } from '../notification/slack.service';
import { PrismaService } from '../prisma/prisma.service';

type LatencyMetrics = NonNullable<
  Awaited<ReturnType<MetricsQueryService['calculatePercentiles']>>
>;

type ErrorRateMetrics = NonNullable<
  Awaited<ReturnType<MetricsQueryService['calculateErrorRate']>>
>;
@Injectable()
export class AnomalyDetectionService {
  private readonly logger = new Logger(AnomalyDetectionService.name);

  private readonly ERROR_RATE_THRESHOLD = 5.0; // 5%
  private readonly LATENCY_P95_THRESHOLD = 1000; // 1000ms

  constructor(
    private readonly metricsQueryService: MetricsQueryService,
    private readonly incidentsService: IncidentsService,
    private readonly incidentEventsService: IncidentEventsService,
    private readonly slackService: SlackService,
    private readonly prisma: PrismaService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES) // Keep at 10 seconds for testing
  async evaluateMetrics() {
    this.logger.log('🕒 Running anomaly detection evaluation...');

    const orgs = await this.prisma.organization.findMany({
      select: { id: true, name: true },
    });
    this.logger.log(`🏢 Found ${orgs.length} organizations to evaluate.`);

    for (const org of orgs) {
      const endTime = new Date();
      // FIXED: 5 * 60 * 1000 = 5 minutes (not 5 * 60 * 60)
      const startTime = new Date(endTime.getTime() - 5 * 60 * 1000);

      try {
        this.logger.log(`📊 Fetching metrics for org: ${org.name}`);

        const [latencyMetrics, errorRateMetrics] = await Promise.all([
          this.metricsQueryService
            .calculatePercentiles({
              metricName: 'http.request.duration',
              organizationId: org.id,
              startTime,
              endTime,
            })
            .catch((err) => {
              this.logger.error('Latency query failed', err);
              return null;
            }),
          this.metricsQueryService
            .calculateErrorRate({
              organizationId: org.id,
              startTime,
              endTime,
            })
            .catch((err) => {
              this.logger.error('Error rate query failed', err);
              return null;
            }),
        ]);

        this.logger.log(
          `📈 Metrics Result -> p95: ${latencyMetrics?.p95}ms, Error Rate: ${errorRateMetrics?.errorRate}%`,
        );

        const isLatencyBreached =
          latencyMetrics?.p95 &&
          latencyMetrics.p95 > this.LATENCY_P95_THRESHOLD;
        const isErrorRateBreached =
          errorRateMetrics?.errorRate &&
          errorRateMetrics.errorRate > this.ERROR_RATE_THRESHOLD;

        if (isLatencyBreached || isErrorRateBreached) {
          this.logger.warn(
            `🚨 ANOMALY DETECTED for org ${org.name}: p95=${latencyMetrics?.p95}ms, errRate=${errorRateMetrics?.errorRate}%`,
          );

          const activeIncidents =
            await this.incidentsService.findByOrganization(org.id);
          const hasOpenIncident = activeIncidents.some(
            (inc) =>
              inc.status === 'INVESTIGATING' || inc.status === 'MITIGATED',
          );

          if (!hasOpenIncident) {
            this.logger.log(
              '✅ No open incidents. Creating auto-incident and sending Slack alert...',
            );
            await this.createAutoIncident(
              org,
              latencyMetrics,
              errorRateMetrics,
            );
          } else {
            this.logger.log(
              '⏭️ Anomaly detected, but an incident is already open. Skipping creation.',
            );
          }
        } else {
          this.logger.log('✅ Metrics are within normal thresholds.');
        }
      } catch (error) {
        this.logger.error(
          `❌ Failed to evaluate metrics for org ${org.id}`,
          error,
        );
      }
    }
  }

  private async createAutoIncident(
    org: { id: string; name: string },
    latencyMetrics: LatencyMetrics | null,
    errorRateMetrics: ErrorRateMetrics | null,
  ) {
    const title = `[AUTO-DETECTED] Performance Degradation in ${org.name}`;
    const description = `Automated anomaly detection triggered an incident. Error rate: ${errorRateMetrics?.errorRate}%, p95 Latency: ${latencyMetrics?.p95}ms over the last 5 minutes.`;

    const incident = await this.incidentsService.create({
      title,
      description,
      severity: 'HIGH',
      organizationId: org.id,
    });

    await this.incidentEventsService.create(
      {
        incidentId: incident.id,
        type: 'SYSTEM_ALERT',
        actor: 'system:anomaly-detector',
        message: `Automatically created incident due to metric breach: Error Rate ${errorRateMetrics?.errorRate}%, p95 Latency ${latencyMetrics?.p95}ms.`,
        metadata: { latencyMetrics, errorRateMetrics },
      },
      org.id,
    );

    await this.slackService.sendMessage(
      `🚨 Auto-Detected Incident: ${title}`,
      `Error Rate: ${errorRateMetrics?.errorRate}%\np95 Latency: ${latencyMetrics?.p95}ms\n\nIncident created automatically. Check the dashboard for AI analysis.`,
      '#ef4444',
    );

    this.logger.log(
      `🎉 Successfully auto-created incident ${incident.id} and sent Slack alert!`,
    );
  }
}
