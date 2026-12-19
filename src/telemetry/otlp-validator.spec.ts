import { isOtelTracePayload } from './otlp-validator';

const valid = () => ({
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
              traceId: '0123456789abcdef0123456789abcdef',
              spanId: '0123456789abcdef',
              startTimeUnixNano: '1000000000',
              endTimeUnixNano: '2000000000',
              attributes: [
                {
                  key: 'http.status_code',
                  value: { intValue: 503 },
                },
              ],
              status: {
                code: 2,
                message: 'Internal server error',
              },
            },
          ],
        },
      ],
    },
  ],
});

type Mutator = (payload: ReturnType<typeof valid>) => void;

const invalid = (mutate: Mutator) => {
  const payload = valid();
  mutate(payload);
  return payload;
};

describe('isOtelTracePayload', () => {
  it('accepts a well-formed payload', () => {
    expect(isOtelTracePayload(valid())).toBe(true);
  });

  it.each([
    ['a non-object', 'nope'],
    ['null', null],
    ['an array', []],
    ['missing resourceSpans', {}],
    ['resourceSpans as a string', { resourceSpans: 'invalid' }],
    ['resourceSpans as an object', { resourceSpans: {} }],

    [
      'a non-object resource span',
      invalid((p) => {
        p.resourceSpans[0] = 'invalid' as never;
      }),
    ],
    [
      'resource as a non-object',
      invalid((p) => {
        p.resourceSpans[0].resource = 'invalid' as never;
      }),
    ],
    [
      'resource attributes as a non-array',
      invalid((p) => {
        p.resourceSpans[0].resource.attributes = 'invalid' as never;
      }),
    ],
    [
      'an invalid resource attribute',
      invalid((p) => {
        p.resourceSpans[0].resource.attributes[0].key = 123 as never;
      }),
    ],
    [
      'scopeSpans as a non-array',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans = 'invalid' as never;
      }),
    ],
    [
      'a non-object scope',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0] = 'invalid' as never;
      }),
    ],
    [
      'spans as a non-array',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans = 'invalid' as never;
      }),
    ],
    [
      'a non-object span',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0] = 'invalid' as never;
      }),
    ],
    [
      'an invalid traceId',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].traceId =
          '0123456789abcdef0123456789abcde';
      }),
    ],
    [
      'an invalid spanId',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].spanId = '0123456789abcde';
      }),
    ],
    [
      'a non-hexadecimal traceId',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].traceId =
          'g123456789abcdef0123456789abcdef';
      }),
    ],
    [
      'a non-numeric timestamp',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].startTimeUnixNano = 'invalid';
      }),
    ],
    [
      'a negative timestamp',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].startTimeUnixNano = '-1';
      }),
    ],
    [
      'a timestamp above uint64 maximum',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].startTimeUnixNano =
          '18446744073709551616';
      }),
    ],
    [
      'attributes as a non-array',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes =
          'invalid' as never;
      }),
    ],
    [
      'an attribute without a key',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].key =
          undefined as never;
      }),
    ],
    [
      'an attribute without a value',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].value =
          undefined as never;
      }),
    ],
    [
      'an attribute with multiple value types',
      invalid((p) => {
        Object.assign(
          p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].value,
          { boolValue: true },
        );
      }),
    ],
    [
      'an attribute with an invalid stringValue',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].value = {
          stringValue: 123,
        } as never;
      }),
    ],
    [
      'an attribute with an invalid boolValue',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].value = {
          boolValue: 'true',
        } as never;
      }),
    ],
    [
      'an attribute with an invalid doubleValue',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].value = {
          doubleValue: Infinity,
        } as never;
      }),
    ],
    [
      'an attribute with an invalid arrayValue',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].attributes[0].value = {
          arrayValue: [],
        } as never;
      }),
    ],
    [
      'an invalid status object',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].status = 'invalid' as never;
      }),
    ],
    [
      'an unsupported status code',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].status.code = 3;
      }),
    ],
    [
      'a non-string status message',
      invalid((p) => {
        p.resourceSpans[0].scopeSpans[0].spans[0].status.message = 123 as never;
      }),
    ],
  ])('rejects %s', (_label, input) => {
    expect(isOtelTracePayload(input)).toBe(false);
  });
});
