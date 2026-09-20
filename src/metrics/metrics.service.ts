import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Extract metrics from an OTel trace and store them
   */
  async extractAndStoreMetrics(payload: any, organizationId: string) {
    const resourceAttrs = payload.resourceSpans?.[0]?.resource?.attributes || [];
    const serviceName = this.getAttrValue(resourceAttrs, 'service.name');
    
    const spans = payload.resourceSpans?.[0]?.scopeSpans?.[0]?.spans || [];
    
    for (const span of spans) {
      const spanName = span.name;
      const attrs = span.attributes || [];
      
      // Extract HTTP-specific metrics
      const httpMethod = this.getAttrValue(attrs, 'http.method');
      const httpStatus = this.getAttrValue(attrs, 'http.status_code');
      
      // Calculate duration in milliseconds
      const startTime = BigInt(span.startTimeUnixNano || 0);
      const endTime = BigInt(span.endTimeUnixNano || 0);
      const durationMs = Number(endTime - startTime) / 1_000_000; // Convert nanoseconds to milliseconds
      
      // Store latency histogram
      if (durationMs > 0) {
        await this.storeMetric({
          name: 'http.request.duration',
          type: 'HISTOGRAM',
          value: durationMs,
          unit: 'ms',
          timestamp: new Date(Number(startTime) / 1_000_000), // Convert to milliseconds
          organizationId,
          labels: {
            service: serviceName,
            method: httpMethod,
            span: spanName,
          },
        });
      }
      
      // Store error counter
      if (httpStatus && parseInt(httpStatus) >= 500) {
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
      
      // Store request counter (all requests)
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
          status: httpStatus || 'unknown',
          span: spanName,
        },
      });
    }
  }

  /**
   * Store a single metric data point
   */
  private async storeMetric(params: {
    name: string;
    type: 'HISTOGRAM' | 'COUNTER' | 'GAUGE';
    value: number;
    unit: string;
    timestamp: Date;
    organizationId: string;
    labels: Record<string, string | null>;
  }) {
    // Find or create the metric definition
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

    // Store the data point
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

  private getAttrValue(attributes: any[], key: string): string | null {
    const attr = attributes.find((a) => a.key === key);
    if (!attr || !attr.value) return null;
    return attr.value.stringValue || attr.value.intValue?.toString() || null;
  }
}