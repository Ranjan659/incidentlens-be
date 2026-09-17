import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateIncidentDto,
  CreateIncidentDtoSchema,
} from './dto/create-incident.dto';

@Injectable()
export class IncidentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateIncidentDto) {
    const validatedData = CreateIncidentDtoSchema.parse(dto);

    // Verify organization exists (Multi-tenant boundary)

    const organization = await this.prisma.organization.findUnique({
      where: {
        id: validatedData.organizationId,
      },
    });

    if (!organization) {
      throw new NotFoundException(
        `Organization with ID ${validatedData.organizationId} not found`,
      );
    }
    return this.prisma.incident.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        severity: validatedData.severity,
        organizationId: validatedData.organizationId,
      },
    });
  }

  async findByOrganization(organizationId: string) {
    return this.prisma.incident.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, organizationId: string) {
    const incident = await this.prisma.incident.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!incident) {
      throw new NotFoundException(
        `Incident with ID ${id} not found in this organization`,
      );
    }
    return incident;
  }
}
