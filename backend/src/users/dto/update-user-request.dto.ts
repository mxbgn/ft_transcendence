import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserRequestDto {
  @ApiProperty({ format: 'email', example: 'alex@example.com' })
  email?: string;

  @ApiProperty({ example: 'alex' })
  firstName? : string;

  @ApiProperty({  })







}