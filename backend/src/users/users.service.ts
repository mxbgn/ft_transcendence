import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity.js';
import { UpdateUserRequestDto } from './dto/update-user-request.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)  //Ask NestJS for the repository associated with User
    private readonly userRepository: Repository<User>, //userRepository → Object for accessing the table
  ) {}

  //Create
  createUser(input: {
    email: string;
    passwordHash: string;
    displayName: string;
    firstName?: string;
    lastName?: string;
  }): Promise<User> {
    const user = this.userRepository.create(input);  //create() creates a new User entity object in memory
    return this.userRepository.save(user);               //save() sends the data to PostgreSQL through TypeORM
  }                                                      //The method returns a Promise resolving to the saved user

  //Read
  findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  findById(id: number): Promise<User | null> {
    return this.userRepository.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOneBy({ email });
  }

  //Update
  async updateUser(id: number, dto: UpdateUserRequestDto): Promise<User> {
    const user = await this.findById(id);

    if (user === null) {
      throw new NotFoundException('User not found');
    }

    if (dto.email !== undefined) user.email = dto.email;
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.displayName !== undefined) user.displayName = dto.displayName;

    return this.userRepository.save(user);
  }

  //Delete
  async deleteUser(id: number): Promise<void> {
    const result = await this.userRepository.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException(`User ${id} not found`);
    }
  }


}

