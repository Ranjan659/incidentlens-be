import {
    Controller,
    Get, 
    Post, 
    Body,
    Param,
    HttpCode,
    HttpStatus
} from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import type { CreateOrganizationDto } from './dto/create-organization.dto';

@Controller('organizations')
export class OrganizationsController{

    constructor(private readonly organizationService: OrganizationsService){}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    create(@Body() createOrganizationDto: CreateOrganizationDto){
        return this.organizationService.create(createOrganizationDto)
    }

    @Get()
    findAll(){
        return this.organizationService.findAll()
    }

    @Get(':id')
    findOne(@Param('id') id:string){
        return this.organizationService.findOne(id)
    }
}