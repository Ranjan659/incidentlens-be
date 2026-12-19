import { Module, Global } from '@nestjs/common';
import { IpfsService } from './ipfs.service';

@Global() // Make it globally available
@Module({
  providers: [IpfsService],
  exports: [IpfsService],
})
export class IpfsModule {}
