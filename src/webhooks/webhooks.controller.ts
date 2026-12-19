import { Controller, Post, Body, Headers, Query } from '@nestjs/common';
import { IncidentEventsService } from '../incident-events/incident-events.service';
import { IncidentsService } from '../incidents/incidents.service';
import { SlackService } from 'src/notification/slack.service';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function getNestedString(
  value: unknown,
  parent: string,
  property: string,
): string | undefined {
  if (!isRecord(value)) return undefined;

  const nested = value[parent];

  if (!isRecord(nested)) return undefined;

  const result = nested[property];

  return typeof result === 'string' ? result : undefined;
}

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly incidentEventsService: IncidentEventsService,
    private readonly incidentsService: IncidentsService,
    private readonly slackService: SlackService,
  ) {}

  @Post('github')
  async handleGitHubWebhook(
    @Headers('x-github-event') eventType: string,
    @Body() payload: unknown,
    @Query('organizationId') organizationId: string,
  ) {
    if (eventType === 'deployment' || eventType === 'push') {
      const repo =
        getNestedString(payload, 'repository', 'name') || 'unknown-repo';

      const headCommitId = getNestedString(payload, 'head_commit', 'id');

      const deploymentSha = getNestedString(payload, 'deployment', 'sha');

      const commit = (headCommitId || deploymentSha || 'unknown').substring(
        0,
        7,
      );

      const deployer =
        getNestedString(payload, 'sender', 'login') || 'unknown-user';

      const environment =
        getNestedString(payload, 'deployment', 'environment') || 'production';

      const message = `🚀 Deployed commit \`${commit}\` to \`${environment}\` by @${deployer}`;

      const incidents =
        await this.incidentsService.findByOrganization(organizationId);

      const activeIncidents = incidents.filter(
        (incident) =>
          incident.status === 'INVESTIGATING' ||
          incident.status === 'MITIGATED',
      );

      for (const incident of activeIncidents) {
        await this.incidentEventsService.create(
          {
            incidentId: incident.id,
            type: 'DEPLOYMENT',
            actor: `github:${deployer}`,
            message,
            metadata: {
              repo,
              commit,
              environment,
              eventType,
            },
          },
          organizationId,
        );
      }

      console.log(`GitHub ${eventType} logged for commit ${commit}`);

      await this.slackService.sendMessage(
        `🚀 Deployment: ${repo}`,
        `Commit \`${commit}\` deployed to \`${environment}\` by @${deployer}.\n\nLinked to active incidents.`,
        '#8b5cf6',
      );
    }

    return { status: 'ok' };
  }
}
