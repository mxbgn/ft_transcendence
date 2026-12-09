import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateHelloDto {
  @ApiProperty({
    description: 'Greeting message',
    example: 'Hello',
  })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({
    description: 'The language of the greeting',
    example: 'English',
  })
  @IsString()
  @IsNotEmpty()
  language: string;
}
