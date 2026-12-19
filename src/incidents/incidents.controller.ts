import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Query,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import type { CreateIncidentDto } from './dto/create-incident.dto';

@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createIncidentDto: CreateIncidentDto) {
    return this.incidentsService.create(createIncidentDto);
  }

  @Get()
  findByOrganization(@Query('organizationId') organizationId: string) {
    return this.incidentsService.findByOrganization(organizationId);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.incidentsService.findOne(id, organizationId);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Query('organizationId') organizationId: string,
    @Body()
    body: {
      status: 'INVESTIGATING' | 'MITIGATED' | 'RESOLVED' | 'POST_MORTEM';
      actor?: string;
    },
  ) {
    if (!organizationId) {
      throw new Error('OrganizationId query parameter is required');
    }

    return this.incidentsService.updateStatus(
      id,
      organizationId,
      body.status,
      body.actor || 'system',
    );
  }
}
