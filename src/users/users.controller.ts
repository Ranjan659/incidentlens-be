import {
  Controller,
  Param,
  HttpCode,
  HttpStatus,
  Get,
  Post,
  Body,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import type { CreateUserDto } from './dto/create-user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly userService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  findByOrganization(@Query('organizationId') organizationid: string) {
    return this.userService.findByOrganization(organizationid);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.userService.findOne(id, organizationId);
  }
}
