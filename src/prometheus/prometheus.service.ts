import { Injectable } from '@nestjs/common';
import { Counter, Gauge } from 'prom-client';

@Injectable()
export class PrometheusService {
  public readonly activeIncidentsGauge: Gauge<string>;
  public readonly aiHypothesisCounter: Counter<string>;
  public readonly correlationHintCounter: Counter<string>;

  constructor() {
    this.activeIncidentsGauge = new Gauge({
      name: 'incidentlens_active_incidents_total',
      help: 'Total number of currently active (INVESTIGATING OR MITIGATED) incidents',
      labelNames: ['organization'],
    });

    this.aiHypothesisCounter = new Counter({
      name: 'incidentlens_ai_hypothesis_generated_total',
      help: 'Total number of AI root-cause hypothesis generated',
      labelNames: ['organization', 'confidence'],
    });

    this.correlationHintCounter = new Counter({
      name: 'incidentLens_correlation_hint_processed_total',
      help: 'Total number of telemetry errors automaticaly correlated to incidents',
      labelNames: ['organization', 'service'],
    });
  }
}
