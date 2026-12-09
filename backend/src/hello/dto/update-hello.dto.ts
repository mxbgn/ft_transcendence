import { IsString, IsNotEmpty, ValidateIf, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateHelloDto {
  @ApiPropertyOptional({
    description: 'The greeting message',
    example: 'Hello',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  message?: string;

  @ApiPropertyOptional({
    description: 'Language of the greeting',
    example: 'English',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  language?: string;

  @ApiPropertyOptional({
    description: 'Whether the greeting is formal',
    example: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isFormal?: boolean;
}
