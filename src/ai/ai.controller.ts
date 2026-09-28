import { Controller, Post, Param, Query } from '@nestjs/common';
import { AiService } from './ai.service';
import { IncidentsService } from '../incidents/incidents.service';
import { IncidentEventsService } from '../incident-events/incident-events.service';
import { SlackService } from 'src/notification/slack.service';
import { PrometheusService } from 'src/prometheus/prometheus.service';

@Controller('incidents')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly incidentsService: IncidentsService,
    private readonly incidentEventsService: IncidentEventsService,
    private readonly slackService: SlackService,
    private readonly prometheusService: PrometheusService,
  ) {}

  @Post(':id/analyze')
  async analyzeIncident(
    @Param('id') id: string,
    @Query('organizationId') organizationId: string,
  ) {
    // 1. Fetch incident and its timeline
    const incident = await this.incidentsService.findOne(id, organizationId);

    const events = await this.incidentEventsService.findByIncident(
      id,
      organizationId,
    );

    // 2. Generate hypothesis
    const hypothesis = await this.aiService.generateHypothesis(
      incident.title,
      events,
      organizationId,
    );

    // 3. Append to timeline as an AI_HYPOTHESIS event
    const newEvent = await this.incidentEventsService.create(
      {
        incidentId: id,
        type: 'AI_HYPOTHESIS',
        actor: 'system:ai-reasoning',
        message: hypothesis.hypothesis,
        metadata: {
          confidence: hypothesis.confidence,
          supportingEvidence: hypothesis.supportingEvidence,
          contradictingEvidence: hypothesis.contradictingEvidence,
          nextSteps: hypothesis.nextSteps,
        },
      },
      organizationId,
    );

    //  SEND SLACK NOTIFICATION 🚨
    const confidenceEmoji =
      hypothesis.confidence === 'HIGH'
        ? '🟢'
        : hypothesis.confidence === 'MEDIUM'
          ? '🟡'
          : '';
    await this.slackService.sendMessage(
      `${confidenceEmoji} AI Analysis for: ${incident.title}`,
      `*Hypothesis:* ${hypothesis.hypothesis}\n\n*Confidence:* ${hypothesis.confidence}\n\n*Next Steps:*\n${hypothesis.nextSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`,
      hypothesis.confidence === 'HIGH' ? '#22c55e' : '#ef4444',
    );

    // Increment the counter when successful
    this.prometheusService.aiHypothesisCounter.inc({
      organization: organizationId,
      confidence: hypothesis.confidence,
    });

    return {
      hypothesis,
      event: newEvent,
    };
  }
}
