import {
  Controller,
  Get,
  Post,
  Body,
  ValidationPipe,
  ParseIntPipe,
  Param,
  Patch,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { HelloService } from './hello.service';
import { ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import { HelloResponseDto } from './dto/hello-response.dto';
import { HelloEntity } from './hello.entity';
import { CreateHelloDto } from './dto/create-hello.dto';
import { UpdateHelloDto } from './dto/update-hello.dto';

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

  @Post('messages')
  async create(
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    dto: CreateHelloDto,
  ): Promise<HelloEntity> {
    return this.helloService.create(dto);
  }

  @Get('messages/:id')
  @ApiOperation({ summary: 'Retrieve greeting by id' })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<HelloEntity> {
    return this.helloService.findById(id);
  }

  @Patch('messages/:id')
  @ApiOperation({ summary: 'Updating greeting by ID' })
  async updateById(
    @Param('id', ParseIntPipe) id: number,
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    dto: UpdateHelloDto,
  ): Promise<HelloEntity> {
    return this.helloService.updateById(id, dto);
  }

  @Delete('messages/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete greeting by ID' })
  async deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.helloService.deleteById(id);
  }
}
