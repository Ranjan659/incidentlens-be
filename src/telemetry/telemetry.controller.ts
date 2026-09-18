import { Controller, Post, Body } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TelemetryService } from './telemetry.service';

@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemtryService: TelemetryService) {}

  // Http endpoint to simulate an external system sending telemtry
  @Post('simulate')
  async simulateTelemetry(@Body() payload: any) {
    const result = await this.telemtryService.emitTelemetryEvent(payload);
    return { message: 'Telemetry event emitted to kafka', result };
  }

  // Kafka Consumer Listener
  @MessagePattern('telemetry.events')
  handleTelemetryEvent(@Payload() data: any) {
    return this.telemtryService.processTelemetryEvent(data);
  }
}
