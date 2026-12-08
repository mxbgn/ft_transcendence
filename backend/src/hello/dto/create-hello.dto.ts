import { IsString, IsNotEmpty } from 'class-validator';

export class CreateHelloDto {
  @IsString()
  @IsNotEmpty()
  message: string;

  @IsString()
  @IsNotEmpty()
  language: string;
}
