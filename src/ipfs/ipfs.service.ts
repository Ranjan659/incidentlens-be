import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface IpfsUploadResponse {
  Hash: string;
  Name?: string;
  Size?: string;
}

function isIpfsUploadResponse(value: unknown): value is IpfsUploadResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'Hash' in value &&
    typeof value.Hash === 'string'
  );
}

@Injectable()
export class IpfsService {
  private readonly logger = new Logger(IpfsService.name);
  private readonly apiUrl: string;

  constructor(private configService: ConfigService) {
    this.apiUrl =
      this.configService.get<string>('IPFS_API_URL') || 'http://localhost:5001';
  }

  async uploadData(data: unknown): Promise<string> {
    const formData = new FormData();

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });

    formData.append('file', blob, 'post-mortem.json');

    const response = await fetch(`${this.apiUrl}/api/v0/add`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(`IPFS upload failed: ${response.status} - ${errorText}`);
    }

    const result: unknown = await response.json();

    if (!isIpfsUploadResponse(result)) {
      throw new Error('Invalid IPFS upload response: missing Hash');
    }

    this.logger.log(`Data uploaded to IPFS. CID: ${result.Hash}`);

    return result.Hash;
  }
}
