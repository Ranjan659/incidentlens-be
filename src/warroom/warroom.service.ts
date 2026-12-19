import { Injectable } from '@nestjs/common';

@Injectable()
export class WarroomService {
  // Map<incidentId, Set<peerId>>
  private rooms = new Map<string, Set<string>>();

  register(incidentId: string, peerId: string): string[] {
    if (!this.rooms.has(incidentId)) {
      this.rooms.set(incidentId, new Set());
    }
    this.rooms.get(incidentId)!.add(peerId);
    return Array.from(this.rooms.get(incidentId)!);
  }

  unregister(incidentId: string, peerId: string): void {
    const room = this.rooms.get(incidentId);
    if (room) {
      room.delete(peerId);
      if (room.size === 0) {
        this.rooms.delete(incidentId);
      }
    }
  }
}
