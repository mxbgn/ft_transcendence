import {
  Body,
  Controller,
  // Post,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
} from '@nestjs/common';
import { User } from './user.entity.js';
import { UsersService } from './users.service.js';
import { ApiOkResponse } from '@nestjs/swagger';
import { UpdateUserEmailDto } from './dto/update-user-email.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';

export function toUserResponse(user: User): UserResponseDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    createdAt: user.createdAt,
    offeredTaskIds: user.offeredTaskIds,
    acceptedTaskIds: user.acceptedTaskIds,
  };
}

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOkResponse({ type: UserResponseDto, isArray: true })
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map(toUserResponse);
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<UserResponseDto> {
    const user = await this.usersService.findById(id);

    if (user === null) {
      throw new NotFoundException('User not found');
    }

    return toUserResponse(user);
  }

  @Patch(':id')
  @ApiOkResponse({ type: UserResponseDto })
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateUserEmailDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.updateUser(id, body.email);
    return toUserResponse(user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteUser(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.usersService.deleteUser(id);
  }
}
