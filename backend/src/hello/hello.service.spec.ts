import { Test, TestingModule } from '@nestjs/testing';
import { HelloService } from './hello.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HelloEntity } from './hello.entity';

describe('HelloService', () => {
  let service: HelloService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HelloService,
        {
          provide: getRepositoryToken(HelloEntity),
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<HelloService>(HelloService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
