import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HelloEntity } from './hello.entity';
import { CreateHelloDto } from './dto/create-hello.dto';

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
}
