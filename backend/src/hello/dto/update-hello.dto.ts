import { IsString, IsNotEmpty, ValidateIf } from 'class-validator';

export class UpdateHelloDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  message?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  language?: string;
}
