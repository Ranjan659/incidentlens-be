import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateIncidentDto,
  CreateIncidentDtoSchema,
} from './dto/create-incident.dto';
import { PrometheusService } from 'src/prometheus/prometheus.service';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly prometheusService: PrometheusService,
  ) {}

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

  async updateStatus(
    id: string,
    organizationId: string,
    newStatus: 'INVESTIGATING' | 'MITIGATED' | 'RESOLVED' | 'POST_MORTEM',
    actor: string = 'system',
  ) {
    // 1. Verify ownership first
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

    if (incident.status === newStatus) {
      return incident;
    }
    const [updatedIncident, newEvent] = await this.prisma.$transaction([
      this.prisma.incident.update({
        where: {
          id,
        },
        data: { status: newStatus },
      }),

      // Automatically create a timline event
      this.prisma.incidentEvent.create({
        data: {
          incidentId: id,
          type: 'STATE_CHANGE',
          actor,
          message: `Status changed from ${incident.status} to ${newStatus}`,
          metadata: { oldStatus: incident.status, newStatus },
        },
      }),
    ]);

    return { incident: updatedIncident, event: newEvent };
  }

  // Call this whenevery an incident is created or its status changes
  async updateActiveIncidentMetric(organizationId: string) {
    const count = await this.prisma.incident.count({
      where: {
        organizationId,
        status: { in: ['INVESTIGATING', 'MITIGATED'] },
      },
    });

    // UPDATE the gauge for this specific organization
    this.prometheusService.activeIncidentsGauge.set(
      { organization: organizationId },
      count,
    );
  }
}
