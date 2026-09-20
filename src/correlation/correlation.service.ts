import { Injectable } from '@nestjs/common';
import { IncidentsService } from '../incidents/incidents.service';
import { IncidentEventsService } from '../incident-events/incident-events.service';
import { MetricsService } from 'src/metrics/metrics.service';

@Injectable()
export class CorrelationService {
  constructor(
    private readonly incidentsService: IncidentsService,
    private readonly incidentEventsService: IncidentEventsService,
    private readonly metricsService: MetricsService,
  ) {}

  async processTelemetry(payload: any) {
    // 1. Extract basic info from the OTel payload
    const resourceAttrs = payload.resourceSpans?.[0]?.resource?.attributes || [];
    const orgId = this.getAttrValue(resourceAttrs, 'organization.id');

    // Extract and store metrics (if we have an organization context)
    if (orgId) {
      await this.metricsService.extractAndStoreMetrics(payload, orgId);
    }
    const serviceName = this.getAttrValue(resourceAttrs, 'service.name');
    
    const span = payload.resourceSpans?.[0]?.scopeSpans?.[0]?.spans?.[0];
    const spanName = span?.name;
    const status = span?.status?.code; // 2 = ERROR in OTel
    const attrs = span?.attributes || [];
    const httpStatus = this.getAttrValue(attrs, 'http.status_code');

    // 2. Check if this is an error (HTTP 5xx or OTel Error status)
    const isError = status === 2 || (httpStatus && parseInt(httpStatus) >= 500);

    if (!isError || !orgId) {
      return; // Not an error, or missing tenant context. Ignore.
    }

    console.log(`⚠️ Correlation Engine: Detected error in ${serviceName} (${spanName}) for org ${orgId}`);

    // 3. Find the most recent active incident for this organization
    const activeIncidents = await this.incidentsService.findByOrganization(orgId);
    const activeIncident = activeIncidents.find(
      (inc) => inc.status === 'INVESTIGATING' || inc.status === 'MITIGATED'
    );

    if (!activeIncident) {
      console.log('ℹ️ No active incidents found for this organization. Skipping correlation.');
      return;
    }

    // 4. Auto-append a CORRELATION_HINT to the incident timeline
    const hintMessage = `Detected ${httpStatus ? `HTTP ${httpStatus}` : 'ERROR'} in service '${serviceName}' during span '${spanName}'. This may be related to the ongoing incident.`;
    
    await this.incidentEventsService.create(
      {
        incidentId: activeIncident.id,
        type: 'CORRELATION_HINT',
        actor: 'system:correlation-engine',
        message: hintMessage,
        metadata: { serviceName, spanName, httpStatus, otelStatus: status },
      },
      orgId,
    );

    console.log(`✅ Correlation Engine: Appended hint to incident ${activeIncident.id}`);
  }

  // Helper to extract values from OTel attribute arrays
  private getAttrValue(attributes: any[], key: string): string | null {
    const attr = attributes.find((a) => a.key === key);
    if (!attr || !attr.value) return null;
    return attr.value.stringValue || attr.value.intValue?.toString() || null;
  }
}