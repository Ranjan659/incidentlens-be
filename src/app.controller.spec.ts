
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('should return an ok status and a valid ISO timestamp', () => {
      const result = appController.getHealth();

      expect(result.status).toBe('ok');

      expect(new Date(result.timestamp).toISOString()).toBe(
        result.timestamp,
      );
    });

    it('should generate a fresh timestamp on each call', () => {
      jest.useFakeTimers();

      try {
        jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

        const first = appController.getHealth();

        jest.advanceTimersByTime(5000);

        const second = appController.getHealth();

        expect(first.timestamp).toBe('2026-01-01T00:00:00.000Z');
        expect(second.timestamp).toBe('2026-01-01T00:00:05.000Z');
      } finally {
        jest.useRealTimers();
      }
    });
  }); 
});
