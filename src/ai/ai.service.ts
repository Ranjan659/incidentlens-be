import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '../config/env.validation';
import { AiHypothesisSchema, AiHypothesis } from './dto/ai-schema.dto';
import { MetricsQueryService } from 'src/metrics/metrics-query.service';

@Injectable()
export class AiService {
  private openai: OpenAI;

  constructor(
    private configService: ConfigService<EnvConfig, true>,
    private metricsQueryService: MetricsQueryService,
  ) {
    this.openai = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: this.configService.get('OPENROUTER_API_KEY', { infer: true }),
      defaultHeaders: {
        'HTTP-Referer': 'https://incidentlens.io', // Required by OpenRouter
        'X-Title': 'IncidentLens',
      },
    });
  }

  async generateHypothesis(
    incidentTitle: string,
    timelineEvents: any[],
    organizationId: string,
  ): Promise<AiHypothesis> {
    // 1. Fetch current metrics for context
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 5 * 60 * 1000); // Last 5 minutes

    const [latencyMetrics, errorRateMetrics] = await Promise.all([
      this.metricsQueryService
        .calculatePercentiles({
          metricName: 'http.request.duration',
          organizationId,
          startTime,
          endTime,
        })
        .catch(() => null),

      this.metricsQueryService
        .calculateErrorRate({
          organizationId,
          startTime,
          endTime,
        })
        .catch(() => null),
    ]);

    // 2. Format metrics into a readable string for the AI
    let metricsContext = 'No recent metrics available.';
    if (latencyMetrics && latencyMetrics.count > 0) {
      metricsContext = `
RECENT METRICS (Last 5 Minutes):
- Total Requests: ${errorRateMetrics?.totalRequests || 0}
- Error Rate: ${errorRateMetrics?.errorRate || 0}%
- Latency p50: ${latencyMetrics.p50}ms
- Latency p95: ${latencyMetrics.p95}ms
- Latency p99: ${latencyMetrics.p99}ms
`;
    }
    const formattedTimeline = timelineEvents
      .map(
        (e) =>
          `[${e.createdAt}] ${e.type} by ${e.actor}: ${e.message}${e.metadata ? ` (Metadata: ${JSON.stringify(e.metadata)})` : ''}`,
      )
      .join('\n');

    const systemPrompt = `You are an expert Site Reliability Engineer (SRE) analyzing a production incident.
Your goal is to provide a structured, evidence-based root cause hypothesis.
RULES:
1. Base your hypothesis ONLY on the provided timeline events AND the quantitative metrics.
2. Explicitly mention the metrics (e.g., "p95 latency spiked to X ms", "Error rate is Y%") in your supporting evidence.
3. If there is insufficient evidence, state "Insufficient evidence" and set confidence to "LOW".
4. Be concise, highly actionable, and professional.`;

    const response = await this.openai.beta.chat.completions.parse({
      model:
        this.configService.get('OPENROUTER_MODEL', { infer: true }) ||
        'anthropic/claude-3-haiku-20240307',
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Incident: ${incidentTitle}\n\n${metricsContext}\nTimeline Evidence:\n${formattedTimeline}`,
        },
      ],
      response_format: zodResponseFormat(AiHypothesisSchema, 'ai_hypothesis'),
    });

    if (!response.choices[0].message.parsed) {
      throw new Error('AI failed to return a valid structured response');
    }

    return response.choices[0].message.parsed;
  }
}
