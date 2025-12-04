import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private accountsService: AccountsService) {}

  @Get()
  async getAccounts(@CurrentUser() user: any) {
    return this.accountsService.findByUserId(user.userId);
  }

  @Get(':id/balance')
  async getBalance(@Param('id') id: string, @CurrentUser() user: any) {
    const account = await this.accountsService.findById(id);
    
    // Ensure user can only access their own accounts
    if (account.userId !== user.userId) {
      throw new Error('Unauthorized access to account');
    }
    
    return {
      accountId: account.id,
      balance: Number(account.balance),
      currency: account.currency,
    };
  }
}
