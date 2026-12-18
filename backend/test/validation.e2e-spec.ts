import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';
import { Controller, Get, Query, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { setupValidation } from '../src/validation.config';
import request from 'supertest';

class TestQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number;
}

@Controller('validation')
class TestValidationController {
  @Get()
  validate(@Query() query: TestQueryDto) {
    return {
      page: query.page,
      isDto: query instanceof TestQueryDto,
    };
  }
}

describe('Global validation (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [TestValidationController],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupValidation(app);
    await app.init();
  });

  it('transforms query parameters into a DTO instance', async () => {
    await request(app.getHttpServer()).get('/validation?page=2').expect(200).expect({
      page: 2,
      isDto: true,
    });
  });

  it('returns the standardized validation error format', async () => {
    await request(app.getHttpServer())
      .get('/validation?page=0')
      .expect(400)
      .expect({
        statusCode: 400,
        message: 'Validation failed',
        errors: [
          {
            field: 'page',
            message: 'page must not be less than 1',
          },
        ],
      });
  });

  it('rejects unknown query parameters', async () => {
    await request(app.getHttpServer())
      .get('/validation?page=2&unknown=test')
      .expect(400)
      .expect({
        statusCode: 400,
        message: 'Validation failed',
        errors: [
          {
            field: 'unknown',
            message: 'property unknown should not exist',
          },
        ],
      });
  });

  afterAll(async () => {
    await app.close();
  });
});
