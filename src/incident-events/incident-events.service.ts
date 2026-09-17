import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateIncidentEventDto,
  CreateIncidentEventDtoSchema,
} from './dto/create-incident-event.dto';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class IncidentEventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateIncidentEventDto, organizationId: string) {
    const validatedData = CreateIncidentEventDtoSchema.parse(dto);

    // Multi-tenant boundary: Verify the incident belongs to this organization
    const incident = await this.prisma.incident.findUnique({
      where: {
        id: validatedData.incidentId,
        organizationId,
      },
    });

    if (!incident) {
      throw new NotFoundException(
        `Incident with ID ${validatedData.incidentId} not found in this organization`,
      );
    }

    return this.prisma.incidentEvent.create({
      data: {
        incidentId: validatedData.incidentId,
        type: validatedData.type,
        actor: validatedData.actor,
        message: validatedData.message,
        metadata: validatedData.metadata  as Prisma.InputJsonValue,
      },
    });
  }

  async findByIncident(incidentId: string, organizationId: string){
    const incident = await this.prisma.incident.findUnique({
        where: {
            id: incidentId,
            organizationId
        }
    })

    if(!incident){
    throw new NotFoundException(`Incident with ID ${incidentId} not found in this organization`);
    }

    // Fetch events ordered chronologically (oldest first for the timeline)

    return this.prisma.incidentEvent.findMany({
        where: {
            incidentId
        },
        orderBy: {createdAt: 'desc'}
    })
  }
}
