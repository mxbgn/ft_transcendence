import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt } from 'node:crypto';
import { toUserResponse } from '../users/users.controller.js';
import { UsersService } from '../users/users.service.js';

export interface RegisterDto {
  email: string;
  password: string;
  displayName: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async register(dto: RegisterDto) {
    const salt = randomBytes(16).toString('hex');
    const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
    const key = await new Promise<Buffer>((resolve, reject) => {
      scrypt(dto.password, salt, 64, options, (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derivedKey);
      });
    });
    const passwordHash = `scrypt$${options.N}$${options.r}$${options.p}$${salt}$${key.toString('hex')}`;

    const user = await this.usersService.createUser({
      email: dto.email,
      passwordHash,
      displayName: dto.displayName,
    });

    return toUserResponse(user);
  }
}
