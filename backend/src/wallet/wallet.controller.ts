import {
  Controller,
  Get,
  NotFoundException,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { WalletResponseDto } from './dto/wallet-response.dto';
import { WalletService } from './wallet.service';

// Provisional shape: align with the verified identity supplied by JwtAuthGuard
// once issue #75 is implemented. Never populate this from client input.
type AuthenticatedRequest = Request & { user?: { id: number } };

// TODO(#75): add the project's JWT authentication guard before registering
// this controller in WalletModule. This controller does not verify JWTs.
@Controller('wallets')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  @ApiOkResponse({ type: WalletResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  @ApiNotFoundResponse({ description: 'Wallet not found' })
  async getMyWallet(@Req() request: AuthenticatedRequest): Promise<WalletResponseDto> {
    const userId = request.user?.id;
    if (userId === undefined || !Number.isSafeInteger(userId) || userId <= 0) {
      throw new UnauthorizedException('Authentication required');
    }

    const wallet = await this.walletService.getWalletByUserId(userId);
    if (wallet === null) {
      throw new NotFoundException('Wallet not found');
    }

    return {
      available: wallet.getAvailableBalance(),
      held: wallet.getLockedBalance(),
    };
  }
}
