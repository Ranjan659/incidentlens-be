import { MetricsService } from './metrics.service';
import { OtelTracePayload } from '../common/interfaces/otel.interface';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class {},
}));

interface MetricDefinitionData {
  name: string;
  type: 'HISTOGRAM' | 'COUNTER' | 'GAUGE';
  unit: string;
}

interface MetricDataPointData {
  metricId: string;
  value: number;
  timestamp: Date;
  organizationId: string;
  labels: Record<string, string | null>;
}

interface MetricCreateArgs {
  data: MetricDefinitionData;
}

interface DataPointCreateArgs {
  data: MetricDataPointData;
}

interface MetricDefinitionResult extends MetricDefinitionData {
  id: string;
}

type FindUniqueMock = jest.Mock<
  Promise<MetricDefinitionResult | null>,
  [{ where: { name: string } }]
>;

type MetricCreateMock = jest.Mock<
  Promise<MetricDefinitionResult>,
  [MetricCreateArgs]
>;

type DataPointCreateMock = jest.Mock<
  Promise<Record<string, never>>,
  [DataPointCreateArgs]
>;

describe('MetricsService', () => {
  const getMetricNames = (): string[] =>
    fakePrisma.metricDefinition.create.mock.calls.map(
      ([args]) => args.data.name,
    );

  const getStoredMetricIds = (): string[] =>
    fakePrisma.metricDataPoint.create.mock.calls.map(
      ([args]) => args.data.metricId,
    );
  let service: MetricsService;

  let fakePrisma: {
    metricDefinition: {
      findUnique: FindUniqueMock;
      create: MetricCreateMock;
    };
    metricDataPoint: {
      create: DataPointCreateMock;
    };
  };

  const buildPayload = (
    status: number,
    startTimeUnixNano = '1000000000',
    endTimeUnixNano = '2000000000',
  ): OtelTracePayload => ({
    resourceSpans: [
      {
        resource: {
          attributes: [
            {
              key: 'service.name',
              value: { stringValue: 'payment-api' },
            },
          ],
        },
        scopeSpans: [
          {
            spans: [
              {
                name: 'POST /checkout',
                startTimeUnixNano,
                endTimeUnixNano,
                attributes: [
                  {
                    key: 'http.status_code',
                    value: { intValue: status },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });

  beforeEach(() => {
    fakePrisma = {
      metricDefinition: {
        findUnique: jest
          .fn<
            Promise<MetricDefinitionResult | null>,
            [{ where: { name: string } }]
          >()
          .mockResolvedValue(null),

        create: jest
          .fn<Promise<MetricDefinitionResult>, [MetricCreateArgs]>()
          .mockImplementation(({ data }) =>
            Promise.resolve({
              id: `id-${data.name}`,
              ...data,
            }),
          ),
      },

      metricDataPoint: {
        create: jest
          .fn<Promise<Record<string, never>>, [DataPointCreateArgs]>()
          .mockResolvedValue({}),
      },
    };

    service = new MetricsService(fakePrisma as never);
  });

  it('should store an error metric for HTTP 503', async () => {
    await service.extractAndStoreMetrics(buildPayload(503), 'org-1');

    expect(getMetricNames()).toContain('http.errors.total');
    expect(getStoredMetricIds()).toContain('id-http.errors.total');

    const errorMetric = fakePrisma.metricDataPoint.create.mock.calls.find(
      ([args]) => args.data.metricId === 'id-http.errors.total',
    );

    expect(errorMetric?.[0].data.organizationId).toBe('org-1');
  });

  it('should not store an error metric for HTTP 404', async () => {
    await service.extractAndStoreMetrics(buildPayload(404), 'org-1');

    expect(getMetricNames()).toContain('http.requests.total');
    expect(getStoredMetricIds()).toContain('id-http.requests.total');

    expect(getMetricNames()).not.toContain('http.errors.total');
  });

  it('should preserve millisecond precision for large nanosecond timestamps', async () => {
    const start = '1700000001122999999';
    const end = '1700000002123000459';

    await service.extractAndStoreMetrics(
      buildPayload(200, start, end),
      'org-1',
    );

    const durationPoint = fakePrisma.metricDataPoint.create.mock.calls.find(
      ([args]) => args.data.metricId === 'id-http.request.duration',
    );

    expect(durationPoint).toBeDefined();
    expect(durationPoint?.[0].data.value).toBe(1000);
    expect(durationPoint?.[0].data.timestamp.getTime()).toBe(1700000001122);
  });
});
