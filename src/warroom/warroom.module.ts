import { Module } from '@nestjs/common';
import { WarroomController } from './warroom.controller';
import { WarroomService } from './warroom.service';

@Module({
  controllers: [WarroomController],
  providers: [WarroomService],
  exports: [WarroomService],
})
export class WarroomModule {}
