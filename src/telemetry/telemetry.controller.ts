import {
  Controller,
  Post,
  Body,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import { EventPattern, Payload } from '@nestjs/microservices';

import { TelemetryService } from './telemetry.service';
import { isOtelTracePayload } from './otlp-validator';

@Controller('telemetry')
export class TelemetryController {
  private readonly logger = new Logger(TelemetryController.name);

  constructor(private readonly telemetryService: TelemetryService) {}

  // HTTP endpoint to receive telemetry from external systems
  @Post('simulate')
  async simulateTelemetry(@Body() payload: unknown) {
    if (!isOtelTracePayload(payload)) {
      throw new BadRequestException('Invalid telemetry payload');
    }

    await this.telemetryService.emitTelemetryEvent(payload);

    return {
      message: 'Telemetry event emitted to Kafka',
    };
  }

  // Kafka Consumer Listener
  @EventPattern('telemetry.events')
  async handleTelemetryEvent(@Payload() data: unknown): Promise<void> {
    if (!isOtelTracePayload(data)) {
      this.logger.warn('Invalid telemetry payload received from Kafka');
      return;
    }

    await this.telemetryService.processTelemetryEvent(data);
  }
}
