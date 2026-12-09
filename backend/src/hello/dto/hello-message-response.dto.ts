import { ApiProperty } from '@nestjs/swagger';
import { HelloResponseDto } from './hello-response.dto';

export class HelloMessageResponseDto extends HelloResponseDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: false })
  isFormal: boolean;
}
