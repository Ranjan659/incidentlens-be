import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class MetricsQueryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Calculate percentiles for a histogram metric over a time range
   */

  async calculatePercentiles(params: {
    metricName: string;
    organizationId: string;
    startTime: Date;
    endTime: Date;
    labels?: Record<string, string>;
  }) {
    console.log('🔍 [MetricsQuery] Querying with params:', {
      metricName: params.metricName,
      organizationId: params.organizationId,
      startTime: params.startTime.toISOString(),
      endTime: params.endTime.toISOString(),
    });

    const metric = await this.prisma.metricDefinition.findUnique({
      where: { name: params.metricName },
    });

    console.log('🔍 [MetricsQuery] Found metric definition:', metric?.id);

    if (!metric) {
      throw new Error(`Metric ${params.metricName} not found`);
    }

    // 1. Try with time filter
    const dataPoints = await this.prisma.metricDataPoint.findMany({
      where: {
        metricId: metric.id,
        organizationId: params.organizationId,
        timestamp: {
          gte: params.startTime,
          lte: params.endTime,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    console.log(
      '🔍 [MetricsQuery] Found dataPoints WITH time filter:',
      dataPoints.length,
    );

    // 2. If 0, try WITHOUT time filter to see what's actually in the DB
    if (dataPoints.length === 0) {
      const allDataPoints = await this.prisma.metricDataPoint.findMany({
        where: {
          metricId: metric.id,
          organizationId: params.organizationId,
        },
        take: 3,
        orderBy: { timestamp: 'desc' },
      });

      console.log(
        '🔍 [MetricsQuery] Found dataPoints WITHOUT time filter:',
        allDataPoints.length,
      );
      if (allDataPoints.length > 0) {
        console.log(
          '🔍 [MetricsQuery] Latest DB timestamp:',
          allDataPoints[0].timestamp.toISOString(),
        );
        console.log(
          '🔍 [MetricsQuery] DB organizationId:',
          JSON.stringify(allDataPoints[0].organizationId),
        );
      }
    }

    if (dataPoints.length === 0) {
      return {
        p50: null,
        p95: null,
        p99: null,
        count: 0,
        min: null,
        max: null,
        avg: null,
      };
    }

    const values = dataPoints.map((dp) => dp.value).sort((a, b) => a - b);
    const p50 = this.calculatePercentile(values, 50);
    const p95 = this.calculatePercentile(values, 95);
    const p99 = this.calculatePercentile(values, 99);

    return {
      p50,
      p95,
      p99,
      count: values.length,
      min: values[0],
      max: values[values.length - 1],
      avg: values.reduce((sum, v) => sum + v, 0) / values.length,
    };
  }

  /**
   * Calculate error rate over a time range
   */

  async calculateErrorRate(params: {
    organizationId: string;
    startTime: Date;
    endTime: Date;
    labels?: Record<string, string>;
  }) {
    const { organizationId, startTime, endTime, labels } = params;

    // 1. Count total requests
    const totalRequests = await this.countMetric({
      metricName: 'http.requests.total',
      organizationId,
      startTime,
      endTime,
      labels,
    });

    // 2. Count total errors
    const totalErrors = await this.countMetric({
      metricName: 'http.errors.total',
      organizationId,
      startTime,
      endTime,
      labels,
    });

    // 3. Calculate error rate
    const errorRate =
      totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;

    return {
      totalRequests,
      totalErrors,
      errorRate: Math.round(errorRate * 100) / 100, // Round to 2 decimal places
      timeWindowSeconds: (endTime.getTime() - startTime.getTime()) / 1000,
    };
  }

  /**
   * Calculate request rate (requests per second)
   */

  async calculateRequestRate(params: {
    organizationId: string;
    startTime: Date;
    endTime: Date;
    labels?: Record<string, string>;
  }) {
    const { organizationId, startTime, endTime, labels } = params;

    const totalRequests = await this.countMetric({
      metricName: 'http.requests.total',
      organizationId,
      startTime,
      endTime,
      labels,
    });

    const timeWindowSeconds = (endTime.getTime() - startTime.getTime()) / 1000;
    const requestsPerSecond = totalRequests / timeWindowSeconds;

    return {
      totalRequests,
      requestsPerSecond: Math.round(requestsPerSecond * 100) / 100,
      timeWindowSeconds,
    };
  }

  /**
   * Get time-bucketed data for charting
   */
  async getTimeBucketedData(params: {
    metricName: string;
    organizationId: string;
    startTime: Date;
    endTime: Date;
    bucketSizeMinutes: number;
    labels?: Record<string, string>;
  }) {
    const {
      metricName,
      organizationId,
      startTime,
      endTime,
      bucketSizeMinutes,
      labels,
    } = params;

    const metric = await this.prisma.metricDefinition.findUnique({
      where: { name: metricName },
    });

    if (!metric) {
      throw new Error(`Metric ${metricName} not found`);
    }

    // Fetch all data points
    const dataPoints = await this.prisma.metricDataPoint.findMany({
      where: {
        metricId: metric.id,
        organizationId,
        timestamp: {
          gte: startTime,
          lte: endTime,
        },
        ...(labels && {
          labels: {
            path: [],
            string_contains: JSON.stringify(labels),
          },
        }),
      },
      orderBy: {
        timestamp: 'asc',
      },
    });

    // Group data points into buckets
    const buckets = new Map<string, number[]>();
    const bucketSizeMs = bucketSizeMinutes * 60 * 1000;

    for (const dp of dataPoints) {
      const bucketTime = new Date(
        Math.floor(dp.timestamp.getTime() / bucketSizeMs) * bucketSizeMs,
      );
      const bucketKey = bucketTime.toISOString();

      if (!buckets.has(bucketKey)) {
        buckets.set(bucketKey, []);
      }
      buckets.get(bucketKey)!.push(dp.value);
    }

    // Calculate aggregations for each bucket
    const timeSeries = Array.from(buckets.entries()).map(
      ([timestamp, values]) => {
        const sorted = values.sort((a, b) => a - b);
        return {
          timestamp,
          count: values.length,
          avg: values.reduce((sum, v) => sum + v, 0) / values.length,
          min: sorted[0],
          max: sorted[sorted.length - 1],
          p50: this.calculatePercentile(sorted, 50),
          p95: this.calculatePercentile(sorted, 95),
        };
      },
    );

    return {
      metricName,
      bucketSizeMinutes,
      timeSeries: timeSeries.sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      ),
    };
  }

  /**
   * Helper: Calculate a specific percentile from a sorted array
   */
  private calculatePercentile(
    sortedValues: number[],
    percentile: number,
  ): number {
    if (sortedValues.length === 0) return 0;

    const index = (percentile / 100) * (sortedValues.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;

    if (upper >= sortedValues.length) {
      return sortedValues[sortedValues.length - 1];
    }

    return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
  }

  /**
   * Helper: Count data points for a metric
   */

  private async countMetric(params: {
    metricName: string;
    organizationId: string;
    startTime: Date;
    endTime: Date;
    labels?: Record<string, string>;
  }) {
    const metric = await this.prisma.metricDefinition.findUnique({
      where: { name: params.metricName },
    });

    if (!metric) {
      return 0;
    }

    const count = await this.prisma.metricDataPoint.count({
      where: {
        metricId: metric.id,
        organizationId: params.organizationId,
        timestamp: {
          gte: params.startTime,
          lte: params.endTime,
        },
        // COMMENT OUT THIS BLOCK:
        // ...(params.labels && {
        //   labels: {
        //     path: [],
        //     string_contains: JSON.stringify(params.labels),
        //   },
        // }),
      },
    });
    return count;
  }
}
