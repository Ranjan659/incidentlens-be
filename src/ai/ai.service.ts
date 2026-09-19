import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '../config/env.validation';

// Strict schema for the AI's response
export const AiHypothesisSchema = z.object({
  hypothesis: z.string().describe('A concise, evidence-based root cause hypothesis.'),
  confidence: z.enum(['HIGH', 'MEDIUM', 'LOW']).describe('Confidence level based on available evidence.'),
  supportingEvidence: z.array(z.string()).describe('Specific facts from the timeline that support this hypothesis.'),
  contradictingEvidence: z.array(z.string()).describe('Any facts that contradict this hypothesis, or empty array if none.'),
  nextSteps: z.array(z.string()).describe('Actionable, specific next steps for the investigating engineer.'),
});

export type AiHypothesis = z.infer<typeof AiHypothesisSchema>;

@Injectable()
export class AiService {
  private openai: OpenAI;

  constructor(private configService: ConfigService<EnvConfig, true>) {
    this.openai = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: this.configService.get('OPENROUTER_API_KEY', { infer: true }),
      defaultHeaders: {
        'HTTP-Referer': 'https://incidentlens.io', // Required by OpenRouter
        'X-Title': 'IncidentLens',
      },
    });
  }

  async generateHypothesis(incidentTitle: string, timelineEvents: any[]): Promise<AiHypothesis> {
    const formattedTimeline = timelineEvents
      .map((e) => `[${e.createdAt}] ${e.type} by ${e.actor}: ${e.message}${e.metadata ? ` (Metadata: ${JSON.stringify(e.metadata)})` : ''}`)
      .join('\n');

    const systemPrompt = `You are an expert Site Reliability Engineer (SRE) analyzing a production incident.
Your goal is to provide a structured, evidence-based root cause hypothesis.
RULES:
1. Base your hypothesis ONLY on the provided timeline events. Do NOT hallucinate facts.
2. If there is insufficient evidence, state "Insufficient evidence" in the hypothesis and set confidence to "LOW".
3. Be concise and highly actionable.`;

    const response = await this.openai.beta.chat.completions.parse({
      model: this.configService.get('OPENROUTER_MODEL', { infer: true }) || 'anthropic/claude-3-haiku-20240307',
      messages: [
        { role: 'system', content: systemPrompt },
        { 
          role: 'user', 
          content: `Incident: ${incidentTitle}\n\nTimeline Evidence:\n${formattedTimeline}` 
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