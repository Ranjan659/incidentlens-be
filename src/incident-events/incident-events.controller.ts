import {
  Controller,
  Post,
  Get,
  Query,
  Body,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { IncidentEventsService } from './incident-events.service';
import type { CreateIncidentEventDto } from './dto/create-incident-event.dto';

@Controller('incident-events')
export class IncidentEventsController {
  constructor(private readonly incidentEventsService: IncidentEventsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() CreateIncidentEventDto: CreateIncidentEventDto,
    @Query('organizationId') organizationId: string,
  ) {
    if (!organizationId) {
      throw new Error('organizationId query parameter is required');
    }
    return this.incidentEventsService.create(
      CreateIncidentEventDto,
      organizationId,
    );
  }

  @Get()
  findByIncident(
    @Query('incidentId') incidentId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.incidentEventsService.findByIncident(
      incidentId,
      organizationId,
    );
  }
}
