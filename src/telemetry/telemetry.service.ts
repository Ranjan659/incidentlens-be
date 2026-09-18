import {
  Injectable,
  Inject,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { Kafka, Admin } from 'kafkajs';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class TelemetryService implements OnModuleInit, OnModuleDestroy {
  private admin: Admin;
  constructor(
    @Inject('KAFKA_SERVICE') private readonly kafkaClient: ClientKafka,
    private readonly prisma: PrismaService,
  ) {
    // Initialize a dedicated Admin Client for topic management

    const kafka = new Kafka({
      brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
    });
    this.admin = kafka.admin();
  }

  async onModuleInit() {
    // 1. Connect the Admin client
    await this.admin.connect();

    // 2. Ensure the topic exists
    await this.ensureTopicExists('telemetry.events');

    // 3. Subscribe to the telemetry topic
    this.kafkaClient.subscribeToResponseOf('telemetry.events');
    await this.kafkaClient.connect();

    console.log('Kafka connected and topics verified');
  }

  async onModuleDestroy() {
    // Gracefully disconnect both clients to prevent resource leaks
    await this.kafkaClient.close();
    await this.admin.disconnect();
  }

  private async ensureTopicExists(topicName: string) {
    try {
      const existingTopics = await this.admin.listTopics();
      if (!existingTopics.includes(topicName)) {
        console.log(`⚠️ Topic ${topicName}' not found. Creating...`);
        await this.admin.createTopics({
          topics: [
            {
              topic: topicName,
              numPartitions: 1, // 1 partition is fine for local dev/MVP
              replicationFactor: 1, // 1 replica is fine for single-node local Kafka
            },
          ],
        });
        console.log(`✅ Topic '${topicName}' created successfully`);
      } else {
        console.log(`✅ Topic '${topicName}' already exists`);
      }
    } catch (error) {
      console.error(`❌ Failed to manage topic '${topicName}':`, error);
      throw error; // Fail fast if we can't ensure our dependencies
    }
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
