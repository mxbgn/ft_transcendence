import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HelloEntity } from './hello.entity';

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
}
