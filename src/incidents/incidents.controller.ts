import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Query, 
  Param, 
  HttpCode, 
  HttpStatus 
} from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import type { CreateIncidentDto } from './dto/create-incident.dto';

@Controller('incidents')
export class IncidentsController{
    constructor(private readonly incidentsService: IncidentsService){}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    create(@Body() createIncidentDto: CreateIncidentDto){
        return this.incidentsService.create(createIncidentDto)
    }

    @Get()
    findByOrganization(@Query('organizationId') organizationId: string){
        return this.incidentsService.findByOrganization(organizationId)
    }

    @Get(':id')
    findOne(@Param('id') id: string,
@Query('organizationId') organizationId: string){
return this.incidentsService.findOne(id, organizationId)
}
}