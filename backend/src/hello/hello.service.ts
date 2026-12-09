import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HelloEntity } from './hello.entity';
import { CreateHelloDto } from './dto/create-hello.dto';
import { UpdateHelloDto } from './dto/update-hello.dto';

@Injectable()
export class HelloService {
  constructor(
    @InjectRepository(HelloEntity)
    private readonly helloRepository: Repository<HelloEntity>,
  ) {}
  getMessage() {
    return {
      message: 'Hello from NestJS!!!',
      language: 'English',
    };
  }

  async findAll(): Promise<HelloEntity[]> {
    return this.helloRepository.find();
  }

  async create(dto: CreateHelloDto): Promise<HelloEntity> {
    const greeting = this.helloRepository.create(dto);
    return this.helloRepository.save(greeting);
  }

  async findById(id: number): Promise<HelloEntity> {
    const greeting = await this.helloRepository.findOneBy({ id: id });

    if (!greeting) {
      throw new NotFoundException(`Greeting with ID ${id} not found`);
    }

    return greeting;
  }

  async updateById(id: number, dto: UpdateHelloDto) {
    if (dto.message === undefined && dto.language === undefined && dto.isFormal === undefined) {
      throw new BadRequestException('At least one property must be provided');
    }
    const greeting = await this.findById(id);

    if (dto.message !== undefined) {
      greeting.message = dto.message;
    }

    if (dto.language !== undefined) {
      greeting.language = dto.language;
    }

    if (dto.isFormal !== undefined) {
      greeting.isFormal = dto.isFormal;
    }

    return this.helloRepository.save(greeting);
  }

  async deleteById(id: number): Promise<void> {
    const result = await this.helloRepository.delete(id);

    if (!result.affected) {
      throw new NotFoundException(`Greeting with ID ${id} not found`);
    }
  }
}
