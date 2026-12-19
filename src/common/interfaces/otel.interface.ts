export interface OtelAttributeValue {
  stringValue?: string;
  intValue?: string | number;
  doubleValue?: number;
  boolValue?: boolean;
}

export interface OtelAttribute {
  key: string;
  value?: OtelAttributeValue;
}

export interface OtelStatus {
  code?: number;
  message?: string;
}

export interface OtelSpan {
  name?: string;
  status?: OtelStatus;
  attributes?: OtelAttribute[];
  startTimeUnixNano?: string | number;
  endTimeUnixNano?: string | number;
}

export interface OtelScopeSpan {
  spans?: OtelSpan[];
}

export interface OtelResource {
  attributes?: OtelAttribute[];
}

export interface OtelResourceSpan {
  resource?: OtelResource;
  scopeSpans?: OtelScopeSpan[];
}

export interface OtelTracePayload {
  resourceSpans?: OtelResourceSpan[];
}
