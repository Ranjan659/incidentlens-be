import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '../config/env.validation';
import { AiHypothesisSchema, AiHypothesis } from './dto/ai-schema.dto';
import { PostMortemSchema, PostMortem } from './dto/post-mortem-schema.dto';
import { MetricsQueryService } from 'src/metrics/metrics-query.service';

interface TimelineEvent {
  createdAt: Date | string;
  type: string;
  actor: string;
  message: string;
  metadata?: unknown;
}

function formatEventDate(date: Date | string): string {
  return date instanceof Date ? date.toISOString() : date;
}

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
    timelineEvents: TimelineEvent[],
    organizationId: string,
  ): Promise<AiHypothesis> {
    // 1. Fetch current metrics for context
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000); // <-- CHANGED: Last 24 hours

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
    let metricsContext = 'No recent metrics available in the last 24 hours.';

    const hasLatencyMetrics = latencyMetrics && latencyMetrics.count > 0;
    const hasErrorMetrics =
      errorRateMetrics && errorRateMetrics.totalRequests > 0;

    if (hasLatencyMetrics || hasErrorMetrics) {
      metricsContext = `
RECENT METRICS (Last 24 Hours):
- Total Requests: ${errorRateMetrics?.totalRequests ?? 0}
- Error Rate: ${errorRateMetrics?.errorRate ?? 0}%
- Latency p50: ${latencyMetrics?.p50 ?? 'N/A'}ms
- Latency p95: ${latencyMetrics?.p95 ?? 'N/A'}ms
- Latency p99: ${latencyMetrics?.p99 ?? 'N/A'}ms
`;
    }
    // 3. Format the timeline
    const formattedTimeline = timelineEvents
      .map(
        (e) =>
          `[${formatEventDate(e.createdAt)}] ${e.type} by ${e.actor}: ${e.message}${
            e.metadata ? ` (Metadata: ${JSON.stringify(e.metadata)})` : ''
          }`,
      )
      .join('\n');

    const systemPrompt = `
You are an expert Site Reliability Engineer (SRE) analyzing a production incident.

You MUST return the response using the provided structured output schema.

Do not return Markdown.
Do not use headings.
Do not use bullet points outside the structured fields.
Do not use code fences.
Do not provide an introduction or explanation outside the structured response.

RULES:
1. Base your hypothesis ONLY on the provided timeline events AND quantitative metrics.
2. Explicitly mention the metrics in supportingEvidence.
3. If there is insufficient evidence, set hypothesis to "Insufficient evidence" and confidence to "LOW".
4. supportingEvidence must contain specific facts from the supplied evidence.
5. contradictingEvidence must be an empty array if there are no contradictions.
6. nextSteps must contain concrete, actionable investigation steps.
7. Keep the hypothesis concise and professional.
`;

    const model =
      this.configService.get('OPENROUTER_MODEL', { infer: true }) ||
      'dots-studio/dots-3-note-preview:free';

    console.log('AI MODEL:', model);
    try {
      const response = await this.openai.beta.chat.completions.parse({
        model,
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: `Incident: ${incidentTitle}

${metricsContext}

Timeline Evidence:
${formattedTimeline}`,
          },
        ],
        response_format: zodResponseFormat(AiHypothesisSchema, 'ai_hypothesis'),
      });

      const message = response.choices[0]?.message;

      console.log('AI RESPONSE:', {
        model: response.model,
        finishReason: response.choices[0]?.finish_reason,
        refusal: message?.refusal,
        parsed: message?.parsed,
      });

      if (!message?.parsed) {
        throw new Error('AI failed to return a valid structured response');
      }

      return message.parsed;
    } catch (error) {
      console.error('AI HYPOTHESIS GENERATION FAILED:', error);

      throw error;
    }
  }

  async generatePostMortem(
    incidentTitle: string,
    organizationId: string,
    timelineEvents: TimelineEvent[],
  ): Promise<PostMortem> {
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);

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

    const metricsContext = latencyMetrics?.count
      ? `Peak Error Rate: ${errorRateMetrics?.errorRate ?? 0}%. Peak p95 Latency: ${latencyMetrics.p95}ms.`
      : 'No quantitative metrics available.';

    const formattedTimeline = timelineEvents
      .map(
        (e) =>
          `[${formatEventDate(e.createdAt)}] [${e.type}] ${e.actor}: ${e.message}`,
      )
      .join('\n');

    const systemPrompt = `You are an expert Site Reliability Engineer writing a formal, blameless Post-Mortem document.
RULES:
1. Be professional, objective, and concise. Focus on systems and processes, not individuals.
2. Base the root cause and timeline strictly on the provided events and metrics.
3. Action items must be specific, assignable, and preventative.
4. Return ONLY valid JSON matching the provided schema.`;

    const response = await this.openai.beta.chat.completions.parse({
      model:
        this.configService.get('OPENROUTER_MODEL', { infer: true }) ||
        'dots-studio/dots-3-note-preview:free',
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Incident: ${incidentTitle}\n\nMetrics Context: ${metricsContext}\n\nTimeline Evidence:\n${formattedTimeline}`,
        },
      ],
      response_format: zodResponseFormat(PostMortemSchema, 'post_mortem'),
    });

    if (!response.choices[0].message.parsed) {
      throw new Error('AI failed to return a valid post-mortem structure');
    }

    return response.choices[0].message.parsed;
  }
}
