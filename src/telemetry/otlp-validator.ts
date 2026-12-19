import { OtelTracePayload } from '../common/interfaces/otel.interface';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidAttribute(attribute: unknown): boolean {
  if (!isRecord(attribute)) return false;
  if (typeof attribute.key !== 'string') return false;

  const value = attribute.value;
  if (!isRecord(value)) return false;

  const supportedTypes = [
    'stringValue',
    'boolValue',
    'intValue',
    'doubleValue',
    'arrayValue',
    'kvlistValue',
    'bytesValue',
  ];

  const presentTypes = supportedTypes.filter(
    (type) => value[type] !== undefined,
  );

  if (presentTypes.length !== 1) return false;

  const type = presentTypes[0];
  const attributeValue = value[type];

  switch (type) {
    case 'stringValue':
      return typeof attributeValue === 'string';

    case 'boolValue':
      return typeof attributeValue === 'boolean';

    case 'intValue':
      return (
        typeof attributeValue === 'string' ||
        (typeof attributeValue === 'number' &&
          Number.isSafeInteger(attributeValue))
      );

    case 'doubleValue':
      return (
        typeof attributeValue === 'number' && Number.isFinite(attributeValue)
      );

    case 'bytesValue':
      return typeof attributeValue === 'string';

    case 'arrayValue':
    case 'kvlistValue':
      return isRecord(attributeValue);

    default:
      return false;
  }
}

function isValidTimestamp(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (!/^\d+$/.test(value)) return false;

  try {
    const timestamp = BigInt(value);
    return timestamp >= 0n && timestamp <= 18446744073709551615n;
  } catch {
    return false;
  }
}

function isValidSpan(span: unknown): boolean {
  if (!isRecord(span)) return false;

  if (
    span.traceId !== undefined &&
    (typeof span.traceId !== 'string' ||
      !/^[a-fA-F0-9]{32}$/.test(span.traceId))
  ) {
    return false;
  }

  if (
    span.spanId !== undefined &&
    (typeof span.spanId !== 'string' || !/^[a-fA-F0-9]{16}$/.test(span.spanId))
  ) {
    return false;
  }

  if (
    span.startTimeUnixNano !== undefined &&
    !isValidTimestamp(span.startTimeUnixNano)
  ) {
    return false;
  }

  if (
    span.endTimeUnixNano !== undefined &&
    !isValidTimestamp(span.endTimeUnixNano)
  ) {
    return false;
  }

  if (
    span.attributes !== undefined &&
    (!Array.isArray(span.attributes) ||
      !span.attributes.every(isValidAttribute))
  ) {
    return false;
  }

  if (span.status !== undefined) {
    if (!isRecord(span.status)) return false;

    if (
      span.status.code !== undefined &&
      ![0, 1, 2].includes(span.status.code as number)
    ) {
      return false;
    }

    if (
      span.status.message !== undefined &&
      typeof span.status.message !== 'string'
    ) {
      return false;
    }
  }

  return true;
}

export function isOtelTracePayload(value: unknown): value is OtelTracePayload {
  if (!isRecord(value)) return false;

  const resourceSpans = value.resourceSpans;

  if (!Array.isArray(resourceSpans)) return false;

  return resourceSpans.every((resourceSpan) => {
    if (!isRecord(resourceSpan)) return false;

    const resource = resourceSpan.resource;
    const scopeSpans = resourceSpan.scopeSpans;

    if (resource !== undefined && !isRecord(resource)) {
      return false;
    }

    if (
      isRecord(resource) &&
      resource.attributes !== undefined &&
      (!Array.isArray(resource.attributes) ||
        !resource.attributes.every(isValidAttribute))
    ) {
      return false;
    }

    if (!Array.isArray(scopeSpans)) return false;

    return scopeSpans.every((scope) => {
      if (!isRecord(scope)) return false;
      if (!Array.isArray(scope.spans)) return false;

      return scope.spans.every(isValidSpan);
    });
  });
}
