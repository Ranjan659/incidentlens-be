// be/seed-telemetry.ts
import 'dotenv/config';

const ORG_ID = '4629f428-8e9b-4ece-9a67-b6aa5967a6a8';
const OTEL_URL = 'http://localhost:4318/v1/traces';

// Helper: Safely convert integer ms to nanoseconds string
const toNano = (ms: number) => `${Math.floor(ms)}000000`;

async function sendTrace(offsetMs: number, latencyMs: number, isError: boolean) {
  const now = Date.now();
  
  // ENSURE THESE ARE INTEGERS
  const startTime = Math.floor(now - offsetMs);
  const endTime = Math.floor(startTime + latencyMs);

  const payload = {
    resourceSpans: [{
      resource: { 
        attributes: [
          { key: 'service.name', value: { stringValue: 'payment-gateway' } },
          { key: 'organization.id', value: { stringValue: ORG_ID } }
        ] 
      },
      scopeSpans: [{
        spans: [{
          name: 'POST /api/checkout',
          startTimeUnixNano: toNano(startTime),
          endTimeUnixNano: toNano(endTime),
          status: { code: isError ? 2 : 0 }, // 2 = ERROR, 0 = OK
          attributes: [
            { key: 'http.method', value: { stringValue: 'POST' } },
            { key: 'http.status_code', value: { intValue: isError ? 500 : 200 } }
          ]
        }]
      }]
    }]
  };

  const response = await fetch(OTEL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`❌ Failed to send trace: ${response.status} - ${errorText}`);
    throw new Error('OTel rejected payload');
  }
}

async function seed() {
  console.log('🚨 Starting ANOMALY DETECTION seed (High Latency + High Error Rate)...');

  // We want these traces to fall exactly within the last 5 minutes 
  // so the Anomaly Detector picks them up.
  const totalRequests = 30;
  const errorRate = 0.8; // 80% errors (Threshold is 5%)
  const latencyMin = 1500; // 1500ms latency (Threshold is 1000ms)
  const latencyMax = 2500;

  for (let i = 0; i < totalRequests; i++) {
    // Offset between 0 and 4 minutes ago
    const offset = Math.random() * 4 * 60 * 1000; 
    const latency = latencyMin + Math.random() * (latencyMax - latencyMin);
    const isError = Math.random() < errorRate;
    
    try {
      await sendTrace(offset, latency, isError);
      await new Promise(r => setTimeout(r, 50)); // 50ms delay
    } catch (err) {
      console.error('Stopping seed due to error.');
      break;
    }
  }

  console.log(`✅ Seed complete! Sent ${totalRequests} traces designed to trigger anomaly detection.`);
  console.log('💡 Tip: Wait up to 5 minutes (or 10 seconds if you changed the cron) for the auto-incident and Slack alert.');
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});