import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DataSource } from 'typeorm';

describe('AppController', () => {
  let appController: AppController;

  const mockQuery = jest.fn();

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: DataSource,
          useValue: {
            query: mockQuery,
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
  describe('health', () => {
    it('should return ok when the database is available', async () => {
      mockQuery.mockResolvedValueOnce([{ result: 1 }]);

      await expect(appController.getHealth()).resolves.toEqual({
        status: 'ok',
      });
    });

    it('should return 503 when the database is unavailable', async () => {
      mockQuery.mockRejectedValueOnce(new Error('Connection failed'));

      await expect(appController.getHealth()).rejects.toMatchObject({
        status: 503,
      });
    });
  });
});
