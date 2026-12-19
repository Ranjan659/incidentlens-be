import { z } from 'zod';

export const AiHypothesisSchema = z.object({
  hypothesis: z
    .string()
    .describe('A concise, evidence-based root cause hypothesis.'),
  confidence: z
    .enum(['HIGH', 'MEDIUM', 'LOW'])
    .describe('Confidence level based on available evidence.'),
  supportingEvidence: z
    .array(z.string())
    .describe('Specific facts from the timeline that support this hypothesis.'),
  contradictingEvidence: z
    .array(z.string())
    .describe(
      'Any facts that contradict this hypothesis, or empty array if none.',
    ),
  nextSteps: z
    .array(z.string())
    .describe(
      'Actionable, specific next steps for the investigating engineer.',
    ),
});

export type AiHypothesis = z.infer<typeof AiHypothesisSchema>;
