import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateOrganizationDto, CreateOrganizationDtoSchema } from "./dto/create-organization.dto";

@Injectable()
export class OrganizationsService{
    constructor(private readonly prisma: PrismaService){}

    async create(dto:CreateOrganizationDto){
        // validate input using Zod
        const validatedData = CreateOrganizationDtoSchema.parse(dto);

        return this.prisma.organization.create({
            data: {
                name: validatedData.name
            }
        })

    }

    async findAll(){
        return this.prisma.organization.findMany({
            orderBy: {
                createdAt: 'desc'
            }
        })
    }

    async findOne(id: string){
        const organization = this.prisma.organization.findUnique({
            where: {id}
        })

        if(!organization){
            throw new NotFoundException(`Organization with ID ${id} not found`);
        }
        return organization;
    }
}