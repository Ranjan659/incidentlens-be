import {
  Injectable,
  Inject,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { Kafka, Admin, Consumer, Producer } from 'kafkajs';
import { PrismaService } from 'src/prisma/prisma.service';
import { CorrelationService } from '../correlation/correlation.service';

@Injectable()
export class TelemetryService implements OnModuleInit, OnModuleDestroy {
  private admin: Admin;
  private consumer: Consumer;
  private producer: Producer;
  constructor(private readonly correlationService: CorrelationService) {
    // Initialize a dedicated Admin Client for topic management

    const kafka = new Kafka({
      brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
    });
    this.admin = kafka.admin();
    this.consumer = kafka.consumer({groupId: 'incidentlens-telemetry-consumer'});
    this.producer = kafka.producer()
  }

  async onModuleInit() {
    // 1. Connect Admin and ensure topic exists
    await this.admin.connect();
    await this.ensureTopicExists('telemetry.events');

    // 2. Connect Producer and Consumer
    await this.producer.connect();
    await this.consumer.connect();

    // 3. Subscribe to the topic
    await this.consumer.subscribe({ topic: 'telemetry.events', fromBeginning: false });

    // 4. Start consuming messages
    await this.consumer.run({
        eachMessage: async({message})=>{
            const value = message.value?.toString();
            if(value){
                try{
                    const data = JSON.parse(value);
                    console.log('✅ Kafka Consumer received telemetry events', data);
                    await this.processTelemetryEvent(data)
                }catch(err){
                    console.error('❌ Failed to parse Kafka message', err)
                }
            }
        }
    })
    

   console.log('✅ Kafka connected, topic verified, and consumer running');
  }

  async onModuleDestroy() {
    // Graceful shutdown
    await this.producer.disconnect();
    await this.consumer.disconnect();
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
    // Native producer send (no RxJS traps)
    await this.producer.send({
      topic: 'telemetry.events',
      messages: [{ value: JSON.stringify(payload) }],
    });
    console.log('✅ Producer: Message successfully sent to Kafka');
  }

async processTelemetryEvent(data: any) {
    // Future: correlation logic goes here

    await this.correlationService.processTelemetry(data);
  }

}
