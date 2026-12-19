import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '../config/env.validation';

@Injectable()
export class SlackService {
  constructor(private configService: ConfigService<EnvConfig, true>) {}

  async sendMessage(title: string, message: string, color: string = '#3b82f6') {
    const webhookUrl = this.configService.get('SLACK_WEBHOOK_URL', {
      infer: true,
    });

    if (!webhookUrl) {
      console.log(
        '⚠️ SLACK_WEBHOOK_URL not configured. Skipping Slack notification.',
      );
      return;
    }

    // Using Slack's Block Kit for a beautiful, structured message
    const payload = {
      attachments: [
        {
          color: color,
          title: title,
          text: message,
          footer: 'IncidentLens AI',
          ts: Math.floor(Date.now() / 1000).toString(),
        },
      ],
    };

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok)
        throw new Error(`Slack API error: ${response.statusText}`);
      console.log('✅ Slack notification sent successfully');
    } catch (error) {
      console.error('❌ Failed to send Slack notification:', error);
    }
  }
}
