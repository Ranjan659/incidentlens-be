import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto, CreateUserDtoSchema } from './dto/create-user.dto';
import { Prisma } from '../generated/prisma/client';


@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const validatedData = CreateUserDtoSchema.parse(dto);
    // Verify the organization exists before creating the user
    const organization = await this.prisma.organization.findUnique({
      where: { id: validatedData.organizationId },
    });

    if (!organization) {
      throw new NotFoundException(
        `Organization with ID ${validatedData.organizationId} not found.`,
      );
    }
    try {
      return await this.prisma.user.create({
        data: {
          email: validatedData.email,
          name: validatedData.name,
          role: validatedData.role,
          organizationId: validatedData.organizationId,
        },
      });
    } catch (error: unknown) {
      if (
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002'
) {
    throw new ConflictException(
        'A user with this email already exists',
    );
}

      throw error;
    }
  }

  async findByOrganization(organizationId: string){
    // Enforece multi-tenant isolation: only return users for the specified organiation

    return this.prisma.user.findMany({
        where: {
            organizationId
        },
        orderBy: {createdAt: 'desc'},
        select: {
            id:true,
            email: true,
            name: true,
            role: true,
            createdAt: true
        }
    })
  }

  async findOne(id: string, organizationId: string){
    const user = await this.prisma.user.findFirst({
        where: {
            id,
            organizationId
        }
    })

    if(!user){
        throw new NotFoundException(`User with ID ${id} not found in this organization`)
    }
    return user;
  }
}
