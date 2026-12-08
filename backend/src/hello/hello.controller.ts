import { Controller, Get } from '@nestjs/common';
import { HelloService } from './hello.service';
import { ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import { HelloResponseDto } from './dto/hello-response.dto';
import { HelloEntity } from './hello.entity';

@Controller('hello')
export class HelloController {
  constructor(private readonly helloService: HelloService) {}

  @Get()
  @ApiOperation({ summary: 'Return a greeting message' })
  @ApiOkResponse({
    description: 'Greeting returned successfully',
    // schema: {
    // 	type: 'object',
    // 	properties: {
    // 		message: {
    // 			type: 'string',
    // 			example: 'Hello from NestJS!!!',
    // 		},
    // 	},
    // },
    type: HelloResponseDto,
  })
  getHello(): HelloResponseDto {
    return this.helloService.getMessage();
  }

  @Get('messages')
  @ApiOperation({ summary: 'Retrieve all stored greetings' })
  async findAll(): Promise<HelloEntity[]> {
    return this.helloService.findAll();
  }
}
