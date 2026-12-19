
import { MetricsService } from './metrics.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class {},
}));

describe('MetricsService', () => {
  let service: MetricsService;

  let fakePrisma: {
    metricDefinition: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
    metricDataPoint: {
      create: jest.Mock;
    };
  };

  const buildPayload = (
    status: number,
    startTimeUnixNano = '1000000000',
    endTimeUnixNano = '2000000000',
  ) => ({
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
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: `id-${data.name}`,
            ...data,
          }),
        ),
      },
      metricDataPoint: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    service = new MetricsService(fakePrisma as never);
  });

  it('should store an error metric for HTTP 503', async () => {
    await service.extractAndStoreMetrics(buildPayload(503), 'org-1');

    expect(fakePrisma.metricDefinition.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'http.errors.total',
          type: 'COUNTER',
        }),
      }),
    );

    expect(fakePrisma.metricDataPoint.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metricId: 'id-http.errors.total',
          organizationId: 'org-1',
        }),
      }),
    );
  });

  it('should not store an error metric for HTTP 404', async () => {
    await service.extractAndStoreMetrics(buildPayload(404), 'org-1');

    // Confirm the request was processed.
    expect(fakePrisma.metricDefinition.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'http.requests.total',
          type: 'COUNTER',
        }),
      }),
    );

    expect(fakePrisma.metricDataPoint.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metricId: 'id-http.requests.total',
          organizationId: 'org-1',
        }),
      }),
    );

    // Confirm no error metric was created.
    expect(fakePrisma.metricDefinition.create).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'http.errors.total',
        }),
      }),
    );
  });

  it('should preserve millisecond precision for large nanosecond timestamps', async () => {
    const start = '1700000001122999999';
    const end = '1700000002123000459';

    await service.extractAndStoreMetrics(
      buildPayload(200, start, end),
      'org-1',
    );

    const durationPoint =
      fakePrisma.metricDataPoint.create.mock.calls.find(
        (call) =>
          call[0].data.metricId === 'id-http.request.duration',
      );

    expect(durationPoint).toBeDefined();

    // Duration should be 1000 milliseconds.
    expect(durationPoint[0].data.value).toBe(1000);

    // BigInt division should preserve the exact millisecond timestamp.
    expect(durationPoint[0].data.timestamp.getTime()).toBe(
      1700000001122,
    );
  });
});
