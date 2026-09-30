import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class IpfsService {
  private readonly logger = new Logger(IpfsService.name);
  private readonly apiUrl: string;

  constructor(private configService: ConfigService) {
    // Defaults to local Docker IPFS node
    this.apiUrl = this.configService.get('IPFS_API_URL') || 'http://localhost:5001';
  }

  async uploadData(data: any): Promise<string> {
    // Node 20+ has native FormData and Blob
    const formData = new FormData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    formData.append('file', blob, 'post-mortem.json');

    const response = await fetch(`${this.apiUrl}/api/v0/add`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`IPFS upload failed: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    this.logger.log(`✅ Data uploaded to IPFS. CID: ${result.Hash}`);
    return result.Hash; // This is the cryptographic Content Identifier
  }
}