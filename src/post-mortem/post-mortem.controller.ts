import { Controller, Post, Param, Query } from '@nestjs/common';
import { AiService } from '../ai/ai.service';
import { IncidentsService } from '../incidents/incidents.service';
import { IncidentEventsService } from '../incident-events/incident-events.service';

@Controller('incidents')
export class PostMortemController {
  constructor(
    private readonly aiService: AiService,
    private readonly incidentsService: IncidentsService,
    private readonly incidentEventsService: IncidentEventsService,
  ) {}

  @Post(':id/generate-post-mortem')
  async generatePostMortem(
    @Param('id') id: string,
    @Query('organizationId') organizationId: string,
  ) {
    const incident = await this.incidentsService.findOne(id, organizationId);
    const events = await this.incidentEventsService.findByIncident(id, organizationId);

    const postMortem = await this.aiService.generatePostMortem(
      incident.title,
      organizationId,
      events,
    );

    const newEvent = await this.incidentEventsService.create(
      {
        incidentId: id,
        type: 'POST_MORTEM_UPDATE',
        actor: 'system:post-mortem-generator',
        message: `Automated Post-Mortem Generated: ${postMortem.executiveSummary}`,
        metadata: {
          rootCause: postMortem.rootCause,
          impact: postMortem.impact,
          timelineSummary: postMortem.timelineSummary,
          actionItems: postMortem.actionItems,
        },
      },
      organizationId,
    );

    return { postMortem, event: newEvent };
  }
}