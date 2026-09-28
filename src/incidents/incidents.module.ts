import { Module } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { IncidentsController } from './incidents.controller';
import { CustomPrometheusModule } from '../prometheus/prometheus.module';


@Module({
  imports: [
    CustomPrometheusModule
  ],
  controllers: [IncidentsController],
  providers: [IncidentsService],
  exports: [IncidentsService],
})
export class IncidentsModule {}