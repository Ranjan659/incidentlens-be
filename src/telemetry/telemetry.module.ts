import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';

@Module({
  //   imports: [
  //     ClientsModule.register([
  //       {
  //         name: 'KAFKA_SERVICE',
  //         transport: Transport.KAFKA,
  //         options: {
  //           client: {
  //             brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
  //           },
  //           consumer: {
  //             groupId: 'incidentlens-telemetry-consumer',
  //           },
  //         },
  //       },
  //     ]),
  //   ],
  controllers: [TelemetryController],
  providers: [TelemetryService],
  exports: [TelemetryService],
})
export class TelemetryModule {}
