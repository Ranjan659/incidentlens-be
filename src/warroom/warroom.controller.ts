import {
  Controller,
  Post,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WarroomService } from './warroom.service';

@Controller('warroom')
export class WarroomController {
  constructor(private readonly warroomService: WarroomService) {}

  @Post(':incidentId/register')
  @HttpCode(HttpStatus.OK)
  register(
    @Param('incidentId') incidentId: string,
    @Body('peerId') peerId: string,
  ) {
    const peers = this.warroomService.register(incidentId, peerId);
    return { peers }; // Returns all peers in the room (including self)
  }

  @Post(':incidentId/unregister')
  @HttpCode(HttpStatus.OK)
  unregister(
    @Param('incidentId') incidentId: string,
    @Body('peerId') peerId: string,
  ) {
    this.warroomService.unregister(incidentId, peerId);
    return { success: true };
  }
}
