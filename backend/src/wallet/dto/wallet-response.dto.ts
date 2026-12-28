import { ApiProperty } from '@nestjs/swagger';

export class WalletResponseDto {
  @ApiProperty({ type: 'integer', minimum: 0, example: 800 })
  available!: number;

  @ApiProperty({ type: 'integer', minimum: 0, example: 200 })
  held!: number;
}
