import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class TelemetryService implements OnModuleInit {
  constructor(
    @Inject('KAFKA_SERVICE') private readonly kafkaClient: ClientKafka,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit() {
    // Subscribe to the telemetry topic
    this.kafkaClient.subscribeToResponseOf('telemetry.events');
    await this.kafkaClient.connect();
  }

  async emitTelemetryEvent(payload: any) {
    return this.kafkaClient.emit('telemetry.events', {
      key: 'telemetry-ingestion',
      value: payload,
      timestamp: Date.now().toString(),
    });
  }

  // Consumer: Process incoming telemetry events
  // The @MessagePattern decorator will be used in the controller
  async processTelemetryEvent(data: any) {
    console.log('Kakfa consumer received telemetry event: ', data);

    // In the future, this will correlate the event and attach it to an incident.
    // For now, we just log it to prove the pipeline works.
    return { status: 'processed', data };
  }
}
