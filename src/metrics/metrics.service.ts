import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  OtelAttribute,
  OtelSpan,
  OtelTracePayload,
} from '../common/interfaces/otel.interface';

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Extract metrics from an OTel trace and store them.
   */
  async extractAndStoreMetrics(
    payload: OtelTracePayload,
    organizationId: string,
  ): Promise<void> {
    const resourceAttrs: OtelAttribute[] =
      payload.resourceSpans?.[0]?.resource?.attributes ?? [];

    const serviceName = this.getAttrValue(resourceAttrs, 'service.name');

    const spans: OtelSpan[] =
      payload.resourceSpans?.[0]?.scopeSpans?.[0]?.spans ?? [];

    for (const span of spans) {
      const attrs = span.attributes ?? [];

      const httpStatus = this.getAttrValue(attrs, 'http.status_code');
      const httpMethod = this.getAttrValue(attrs, 'http.method');
      const spanName = span.name ?? 'unknown';

      const startTime = BigInt(span.startTimeUnixNano ?? 0);
      const endTime = BigInt(span.endTimeUnixNano ?? 0);

      const durationMs = Number((endTime - startTime) / 1_000_000n);

      const timestampMs = Number(startTime / 1_000_000n);

      if (durationMs > 0) {
        await this.storeMetric({
          name: 'http.request.duration',
          type: 'HISTOGRAM',
          value: durationMs,
          unit: 'ms',
          timestamp: new Date(timestampMs),
          organizationId,
          labels: {
            service: serviceName,
            method: httpMethod,
            span: spanName,
          },
        });
      }

      if (httpStatus !== null && Number(httpStatus) >= 500) {
        await this.storeMetric({
          name: 'http.errors.total',
          type: 'COUNTER',
          value: 1,
          unit: 'requests',
          timestamp: new Date(),
          organizationId,
          labels: {
            service: serviceName,
            method: httpMethod,
            status: httpStatus,
            span: spanName,
          },
        });
      }

      await this.storeMetric({
        name: 'http.requests.total',
        type: 'COUNTER',
        value: 1,
        unit: 'requests',
        timestamp: new Date(),
        organizationId,
        labels: {
          service: serviceName,
          method: httpMethod,
          status: httpStatus ?? 'unknown',
          span: spanName,
        },
      });
    }
  }

  /**
   * Store a single metric data point.
   */
  private async storeMetric(params: {
    name: string;
    type: 'HISTOGRAM' | 'COUNTER' | 'GAUGE';
    value: number;
    unit: string;
    timestamp: Date;
    organizationId: string;
    labels: Record<string, string | null>;
  }): Promise<void> {
    let metric = await this.prisma.metricDefinition.findUnique({
      where: { name: params.name },
    });

    if (!metric) {
      metric = await this.prisma.metricDefinition.create({
        data: {
          name: params.name,
          type: params.type,
          unit: params.unit,
        },
      });
    }

    await this.prisma.metricDataPoint.create({
      data: {
        metricId: metric.id,
        value: params.value,
        timestamp: params.timestamp,
        organizationId: params.organizationId,
        labels: params.labels,
      },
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
