import { Controller, Post, Body, Headers, Query } from '@nestjs/common';
import { IncidentEventsService } from '../incident-events/incident-events.service';
import { ConfigService } from '@nestjs/config';
import { SlackService } from 'src/notification/slack.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly incidentEventsService: IncidentEventsService,
    private readonly configService: ConfigService,
    private readonly slackService: SlackService,
  ) {}

  @Post('github')
  async handleGitHubWebhook(
    @Headers('x-github-event') eventType: string,
    @Body() payload: any,
    @Query('organizationId') organizationId: string,
  ) {
    // For local dev, we'll accept all events. In prod, you'd verify the HMAC signature here.
    if (eventType === 'deployment' || eventType === 'push') {
      const repo = payload.repository?.name || 'unknown-repo';
      const commit = payload.head_commit?.id?.substring(0, 7) || payload.deployment?.sha?.substring(0, 7) || 'unknown';
      const deployer = payload.sender?.login || 'unknown-user';
      const environment = payload.deployment?.environment || 'production';

      const message = `🚀 Deployed commit \`${commit}\` to \`${environment}\` by @${deployer}`;

      // We append this to ALL active incidents for this org, as we don't know which incident it relates to yet.
      // The AI will figure out the correlation later!
      const activeIncidents = await this.incidentEventsService['prisma'].incident.findMany({
        where: {
          organizationId,
          status: { in: ['INVESTIGATING', 'MITIGATED'] },
        },
        select: { id: true },
      });

      for (const incident of activeIncidents) {
        await this.incidentEventsService.create(
          {
            incidentId: incident.id,
            type: 'DEPLOYMENT',
            actor: `github:${deployer}`,
            message,
            metadata: { repo, commit, environment, eventType },
          },
          organizationId,
        );
      }

      console.log(`✅ Logged GitHub ${eventType} for commit ${commit}`);
      // 🚨 SEND SLACK NOTIFICATION 🚨
    await this.slackService.sendMessage(
      `🚀 Deployment: ${repo}`,
      `Commit \`${commit}\` deployed to \`${environment}\` by @${deployer}.\n\nLinked to active incidents.`,
      '#8b5cf6' // Purple for deployments
    );
    }

    

    return { status: 'ok' };
  }
}