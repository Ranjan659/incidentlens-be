import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';

import { Kafka, Admin, Consumer, Producer } from 'kafkajs';

import { CorrelationService } from '../correlation/correlation.service';
import { OtelTracePayload } from '../common/interfaces/otel.interface';
import { isOtelTracePayload } from './otlp-validator';

@Injectable()
export class TelemetryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelemetryService.name);

  private readonly admin: Admin;
  private readonly consumer: Consumer;
  private readonly producer: Producer;

  private readonly topic = 'telemetry.events';

  constructor(private readonly correlationService: CorrelationService) {
    const kafka = new Kafka({
      brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
    });

    this.admin = kafka.admin();

    this.consumer = kafka.consumer({
      groupId: 'incidentlens-telemetry-consumer',
    });

    this.producer = kafka.producer();
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.admin.connect();

      await this.ensureTopicExists(this.topic);

      await this.producer.connect();

      await this.consumer.connect();

      await this.consumer.subscribe({
        topic: this.topic,
        fromBeginning: false,
      });

      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          const rawValue = message.value?.toString();

          if (!rawValue) {
            this.logger.warn('Received empty Kafka telemetry message');
            return;
          }

          try {
            const parsed: unknown = JSON.parse(rawValue);

            if (!isOtelTracePayload(parsed)) {
              this.logger.warn(
                `Rejected invalid OTLP telemetry payload: topic=${topic}, partition=${partition}, offset=${message.offset}`,
              );
              return;
            }

            await this.processTelemetryEvent(parsed);

            this.logger.log('Telemetry event processed successfully');
          } catch (error) {
            this.logger.error(
              'Failed to process Kafka telemetry message',
              error instanceof Error ? error.stack : String(error),
            );
          }
        },
      });

      this.logger.log('Kafka connected, topic verified, and consumer running');
    } catch (error) {
      this.logger.error(
        'Kafka initialization failed',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    const results = await Promise.allSettled([
      this.consumer.disconnect(),
      this.producer.disconnect(),
      this.admin.disconnect(),
    ]);

    results.forEach((result) => {
      if (result.status === 'rejected') {
        this.logger.error(
          'Failed to disconnect Kafka resource',
          String(result.reason),
        );
      }
    });

    this.logger.log('Kafka resources disconnected');
  }

  private async ensureTopicExists(topicName: string): Promise<void> {
    try {
      const existingTopics = await this.admin.listTopics();

      if (!existingTopics.includes(topicName)) {
        await this.admin.createTopics({
          topics: [
            {
              topic: topicName,
              numPartitions: 1,
              replicationFactor: 1,
            },
          ],
        });

        this.logger.log(`Topic '${topicName}' created successfully`);
      } else {
        this.logger.log(`Topic '${topicName}' already exists`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to manage topic '${topicName}'`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  async emitTelemetryEvent(payload: OtelTracePayload): Promise<void> {
    if (!isOtelTracePayload(payload)) {
      throw new Error('Invalid OTLP telemetry payload');
    }

    await this.producer.send({
      topic: this.topic,
      messages: [
        {
          value: JSON.stringify(payload),
        },
      ],
    });

    this.logger.log('Producer: Telemetry message sent to Kafka');
  }

  async processTelemetryEvent(data: OtelTracePayload): Promise<void> {
    await this.correlationService.processTelemetry(data);
  }
}
