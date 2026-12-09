import {
  Controller,
  Get,
  Post,
  Body,
  ParseIntPipe,
  Param,
  Patch,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { HelloService } from './hello.service';
import {
  ApiOperation,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiNoContentResponse,
} from '@nestjs/swagger';
import { HelloResponseDto } from './dto/hello-response.dto';
import { HelloEntity } from './hello.entity';
import { CreateHelloDto } from './dto/create-hello.dto';
import { UpdateHelloDto } from './dto/update-hello.dto';
import { HelloMessageResponseDto } from './dto/hello-message-response.dto';

@Controller('hello')
export class HelloController {
  constructor(private readonly helloService: HelloService) {}

  @Get()
  @ApiOperation({ summary: 'Return a greeting message' })
  @ApiOkResponse({
    description: 'Greeting returned successfully',
    type: HelloResponseDto,
  })
  getHello(): HelloResponseDto {
    return this.helloService.getMessage();
  }

  @Get('messages')
  @ApiOperation({ summary: 'Retrieve all stored greetings' })
  @ApiOkResponse({
    description: 'Greetings retrieved successfully',
    type: HelloMessageResponseDto,
    isArray: true,
  })
  async findAll(): Promise<HelloEntity[]> {
    return this.helloService.findAll();
  }

  @Post('messages')
  @ApiOperation({ summary: 'Create a greeting' })
  @ApiCreatedResponse({
    description: 'Greeting created successfully',
    type: HelloMessageResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid request body',
  })
  async create(@Body() dto: CreateHelloDto): Promise<HelloEntity> {
    return this.helloService.create(dto);
  }

  @Get('messages/:id')
  @ApiOperation({ summary: 'Retrieve greeting by id' })
  @ApiOkResponse({
    description: 'Greeting retrieved successfully',
    type: HelloMessageResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid greeting ID',
  })
  @ApiNotFoundResponse({
    description: 'Greeting not found',
  })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<HelloEntity> {
    return this.helloService.findById(id);
  }

  @Patch('messages/:id')
  @ApiOperation({ summary: 'Update greeting by ID' })
  @ApiOkResponse({
    description: 'Greeting updated successfully',
    type: HelloMessageResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid greeting ID or request body',
  })
  @ApiNotFoundResponse({
    description: 'Greeting not found',
  })
  async updateById(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHelloDto,
  ): Promise<HelloEntity> {
    return this.helloService.updateById(id, dto);
  }

  @Delete('messages/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete greeting by ID' })
  @ApiNoContentResponse({ description: 'Greeting deleted successfully' })
  @ApiBadRequestResponse({ description: 'Invalid Greeting ID' })
  @ApiNotFoundResponse({ description: 'Greeting not found' })
  async deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.helloService.deleteById(id);
  }
}
