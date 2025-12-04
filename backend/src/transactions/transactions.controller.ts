import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransferDto } from './dto/transfer.dto';
import { ExchangeDto } from './dto/exchange.dto';
import { TransactionType } from './transaction.entity';
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('transfer')
  async transfer(@Request() req, @Body() transferDto: TransferDto) {
    const userId = req.user.userId;
    return this.transactionsService.transfer(
      userId,
      transferDto.recipientUserId,
      transferDto.currency,
      transferDto.amount,
    );
  }

  @Post('exchange')
  async exchange(@Request() req, @Body() exchangeDto: ExchangeDto) {
    const userId = req.user.userId;
    return this.transactionsService.exchange(
      userId,
      exchangeDto.fromCurrency,
      exchangeDto.toCurrency,
      exchangeDto.amount,
    );
  }

  @Get()
  async getTransactions(
    @Request() req,
    @Query('type') type?: TransactionType,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number = 10,
  ) {
    const userId = req.user.userId;
    return this.transactionsService.findByUserId(userId, type, page, limit);
  }
}
