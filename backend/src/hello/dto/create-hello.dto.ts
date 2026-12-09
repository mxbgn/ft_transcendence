import { IsString, IsNotEmpty, IsBoolean, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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

  @ApiPropertyOptional({
    description: 'Whether the greeting is formal',
    example: true,
    default: false,
  })
  @IsBoolean()
  @ValidateIf((_, value) => value !== undefined)
  isFormal?: boolean;
}
