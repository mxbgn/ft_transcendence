import {
  Controller,
  Get,
  Header,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AppService } from './app.service';
import {
  ApiOperation,
  ApiOkResponse,
  ApiProduces,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Header('Content-Type', 'text/plain')
  @ApiOperation({ summary: 'Return a greeting' })
  @ApiProduces('text/plain')
  @ApiOkResponse({
    description: 'Greeting returned successfully',
    type: String,
  })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOperation({ summary: 'Check database health' })
  @ApiOkResponse({
    description: 'Database is available',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
      },
      required: ['status'],
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'Database is unavailable',
  })
  async getHealth(): Promise<{ status: string }> {
    try {
      await this.appService.checkDatabase();
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Database unavailable');
    }
  }
}
