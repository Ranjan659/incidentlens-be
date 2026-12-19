import { Injectable } from '@nestjs/common';
import { IncidentsService } from '../incidents/incidents.service';
import { IncidentEventsService } from '../incident-events/incident-events.service';
import { MetricsService } from 'src/metrics/metrics.service';
import { PrometheusService } from 'src/prometheus/prometheus.service';
import {
  OtelAttribute,
  OtelTracePayload,
} from '../common/interfaces/otel.interface';

@Injectable()
export class CorrelationService {
  constructor(
    private readonly incidentsService: IncidentsService,
    private readonly incidentEventsService: IncidentEventsService,
    private readonly metricsService: MetricsService,
    private readonly prometheusService: PrometheusService,
  ) {}

  async processTelemetry(payload: OtelTracePayload): Promise<void> {
    const resourceAttrs: OtelAttribute[] =
      payload.resourceSpans?.[0]?.resource?.attributes ?? [];

    const orgId = this.getAttrValue(resourceAttrs, 'organization.id');
    const serviceName = this.getAttrValue(resourceAttrs, 'service.name');

    if (orgId) {
      await this.metricsService.extractAndStoreMetrics(payload, orgId);
    }

    const span = payload.resourceSpans?.[0]?.scopeSpans?.[0]?.spans?.[0];

    const spanName = span?.name;
    const status = span?.status?.code;
    const attrs = span?.attributes ?? [];

    const httpStatus = this.getAttrValue(attrs, 'http.status_code');

    const isError =
      status === 2 || (httpStatus !== null && Number(httpStatus) >= 500);

    if (!isError || !orgId) return;

    const activeIncidents =
      await this.incidentsService.findByOrganization(orgId);

    const activeIncident = activeIncidents.find(
      (inc) => inc.status === 'INVESTIGATING' || inc.status === 'MITIGATED',
    );

    if (!activeIncident) return;

    const hintMessage = `Detected ${
      httpStatus ? `HTTP ${httpStatus}` : 'ERROR'
    } in service '${serviceName}' during span '${spanName}'. This may be related to the ongoing incident.`;

    await this.incidentEventsService.create(
      {
        incidentId: activeIncident.id,
        type: 'CORRELATION_HINT',
        actor: 'system:correlation-engine',
        message: hintMessage,
        metadata: {
          serviceName,
          spanName,
          httpStatus,
          otelStatus: status,
        },
      },
      orgId,
    );

    this.prometheusService.correlationHintCounter.inc({
      organization: orgId,
      service: serviceName || 'unknown',
    });
  }

  private getAttrValue(
    attributes: OtelAttribute[],
    key: string,
  ): string | null {
    const attr = attributes.find((item) => item.key === key);
    const value = attr?.value;

    if (!value) return null;

    if (value.stringValue !== undefined) {
      return value.stringValue;
    }

    if (value.intValue !== undefined) {
      return String(value.intValue);
    }

    if (value.doubleValue !== undefined) {
      return String(value.doubleValue);
    }

    if (value.boolValue !== undefined) {
      return String(value.boolValue);
    }

    return null;
  }
}
