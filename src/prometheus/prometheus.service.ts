import { Injectable } from '@nestjs/common';
import { makeCounterProvider, makeGaugeProvider } from '@willsoto/nestjs-prometheus';

@Injectable()
export class PrometheusService {

}