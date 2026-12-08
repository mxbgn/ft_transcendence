import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserEmailDto {
  @ApiProperty({ format: 'email', example: 'alex@example.com' })
  email!: string;
}