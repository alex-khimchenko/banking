import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Brackets } from 'typeorm';
import { Transaction, TransactionType, TransactionStatus } from './transaction.entity';
import { AccountsService } from '../accounts/accounts.service';
import { LedgerService } from '../ledger/ledger.service';
import { Account, CurrencyType } from '../accounts/account.entity';

// Fixed exchange rate: 1 USD = 0.92 EUR
const EXCHANGE_RATE_USD_TO_EUR = 0.92;
const EXCHANGE_RATE_EUR_TO_USD = 1 / EXCHANGE_RATE_USD_TO_EUR;

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private transactionsRepository: Repository<Transaction>,
    private accountsService: AccountsService,
    private ledgerService: LedgerService,
    private dataSource: DataSource,
  ) {}

  async transfer(
    initiatorUserId: string,
    recipientUserId: string,
    currency: CurrencyType,
    amount: number,
  ): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    // Round to 2 decimal places
    amount = Math.round(amount * 100) / 100;

    // Use transaction to ensure atomicity
    return await this.dataSource.transaction(async (manager) => {
      // Get sender's account with pessimistic lock
      const senderAccount = await manager.findOne(Account, {
        where: { userId: initiatorUserId, currency },
        lock: { mode: 'pessimistic_write' },
      });

      if (!senderAccount) {
        throw new NotFoundException(`Sender ${currency} account not found`);
      }

      // Check sufficient balance
      if (Number(senderAccount.balance) < amount) {
        throw new BadRequestException('Insufficient funds');
      }

      // Get recipient's account with pessimistic lock
      const recipientAccount = await manager.findOne(Account, {
        where: { userId: recipientUserId, currency },
        lock: { mode: 'pessimistic_write' },
      });

      if (!recipientAccount) {
        throw new NotFoundException(`Recipient ${currency} account not found`);
      }

      // Create transaction record
      const transaction = manager.create(Transaction, {
        type: TransactionType.TRANSFER,
        status: TransactionStatus.PENDING,
        initiatorUserId,
        recipientUserId,
        amount,
        currency,
        description: `Transfer ${amount} ${currency} to user ${recipientUserId}`,
      });
      const savedTransaction = await manager.save(Transaction, transaction);

      // Create ledger entries (double-entry bookkeeping)
      // For transfers, convert amount to USD for balance checking
      const amountUsd = currency === CurrencyType.USD 
        ? amount 
        : Math.round(amount * EXCHANGE_RATE_EUR_TO_USD * 100) / 100;
      
      // Capture opening balances before any changes
      const senderOpeningBalance = Number(senderAccount.balance);
      const recipientOpeningBalance = Number(recipientAccount.balance);
      
      // Calculate closing balances
      const senderClosingBalance = senderOpeningBalance - amount;
      const recipientClosingBalance = recipientOpeningBalance + amount;
      
      const ledgerEntries = [
        {
          accountId: senderAccount.id,
          transactionId: savedTransaction.id,
          amount: -amount,
          amountUsd: -amountUsd,
          openingBalance: senderOpeningBalance,
          closingBalance: senderClosingBalance,
          description: `Transfer to ${recipientUserId}`,
        },
        {
          accountId: recipientAccount.id,
          transactionId: savedTransaction.id,
          amount: amount,
          amountUsd: amountUsd,
          openingBalance: recipientOpeningBalance,
          closingBalance: recipientClosingBalance,
          description: `Transfer from ${initiatorUserId}`,
        },
      ];

      await this.ledgerService.createEntries(ledgerEntries, manager);

      // Update account balances
      senderAccount.balance = senderClosingBalance;
      recipientAccount.balance = recipientClosingBalance;

      await manager.save(Account, senderAccount);
      await manager.save(Account, recipientAccount);

      // Mark transaction as completed
      savedTransaction.status = TransactionStatus.COMPLETED;
      await manager.save(Transaction, savedTransaction);

      return savedTransaction;
    });
  }

  async exchange(
    userId: string,
    fromCurrency: CurrencyType,
    toCurrency: CurrencyType,
    amount: number,
  ): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    if (fromCurrency === toCurrency) {
      throw new BadRequestException('Cannot exchange to the same currency');
    }

    // Round to 2 decimal places
    amount = Math.round(amount * 100) / 100;

    // Calculate converted amount
    let convertedAmount: number;
    let exchangeRate: number;

    if (fromCurrency === CurrencyType.USD && toCurrency === CurrencyType.EUR) {
      exchangeRate = EXCHANGE_RATE_USD_TO_EUR;
      convertedAmount = Math.round(amount * exchangeRate * 100) / 100;
    } else if (fromCurrency === CurrencyType.EUR && toCurrency === CurrencyType.USD) {
      exchangeRate = EXCHANGE_RATE_EUR_TO_USD;
      convertedAmount = Math.round(amount * exchangeRate * 100) / 100;
    } else {
      throw new BadRequestException('Unsupported currency exchange');
    }

    // Use transaction to ensure atomicity
    return await this.dataSource.transaction(async (manager) => {
      // Get source account with pessimistic lock
      const sourceAccount = await manager.findOne(Account, {
        where: { userId, currency: fromCurrency },
        lock: { mode: 'pessimistic_write' },
      });

      if (!sourceAccount) {
        throw new NotFoundException(`${fromCurrency} account not found`);
      }

      // Check sufficient balance
      if (Number(sourceAccount.balance) < amount) {
        throw new BadRequestException('Insufficient funds');
      }

      // Get target account with pessimistic lock
      const targetAccount = await manager.findOne(Account, {
        where: { userId, currency: toCurrency },
        lock: { mode: 'pessimistic_write' },
      });

      if (!targetAccount) {
        throw new NotFoundException(`${toCurrency} account not found`);
      }

      // Create transaction record
      const transaction = manager.create(Transaction, {
        type: TransactionType.EXCHANGE,
        status: TransactionStatus.PENDING,
        initiatorUserId: userId,
        amount,
        currency: fromCurrency,
        targetCurrency: toCurrency,
        convertedAmount,
        exchangeRate,
        description: `Exchange ${amount} ${fromCurrency} to ${convertedAmount} ${toCurrency}`,
      });
      const savedTransaction = await manager.save(Transaction, transaction);

      // Create ledger entries (double-entry bookkeeping)
      // Convert both amounts to USD for balance checking
      const sourceAmountUsd = fromCurrency === CurrencyType.USD 
        ? -amount 
        : Math.round(-amount * EXCHANGE_RATE_EUR_TO_USD * 100) / 100;
      const targetAmountUsd = toCurrency === CurrencyType.USD 
        ? convertedAmount 
        : Math.round(convertedAmount * EXCHANGE_RATE_EUR_TO_USD * 100) / 100;
      
      // Capture opening balances before any changes
      const sourceOpeningBalance = Number(sourceAccount.balance);
      const targetOpeningBalance = Number(targetAccount.balance);
      
      // Calculate closing balances
      const sourceClosingBalance = sourceOpeningBalance - amount;
      const targetClosingBalance = targetOpeningBalance + convertedAmount;
      
      const ledgerEntries = [
        {
          accountId: sourceAccount.id,
          transactionId: savedTransaction.id,
          amount: -amount,
          amountUsd: sourceAmountUsd,
          openingBalance: sourceOpeningBalance,
          closingBalance: sourceClosingBalance,
          description: `Exchange to ${toCurrency}`,
        },
        {
          accountId: targetAccount.id,
          transactionId: savedTransaction.id,
          amount: convertedAmount,
          amountUsd: targetAmountUsd,
          openingBalance: targetOpeningBalance,
          closingBalance: targetClosingBalance,
          description: `Exchange from ${fromCurrency}`,
        },
      ];

      await this.ledgerService.createEntries(ledgerEntries, manager);

      // Update account balances
      sourceAccount.balance = sourceClosingBalance;
      targetAccount.balance = targetClosingBalance;

      await manager.save(Account, sourceAccount);
      await manager.save(Account, targetAccount);

      // Mark transaction as completed
      savedTransaction.status = TransactionStatus.COMPLETED;
      await manager.save(Transaction, savedTransaction);

      return savedTransaction;
    });
  }

  async findByUserId(
    userId: string,
    type?: TransactionType,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ transactions: Transaction[]; total: number; page: number; limit: number }> {
    const queryBuilder = this.transactionsRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.ledgerEntries', 'ledgerEntry')
      .leftJoinAndSelect('ledgerEntry.account', 'account')
      .where(
        new Brackets((qb) => {
          qb.where('transaction.initiatorUserId = :userId', { userId })
            .orWhere('transaction.recipientUserId = :userId', { userId });
        })
      )
      .orderBy('transaction.createdAt', 'DESC');

    if (type) {
      queryBuilder.andWhere('transaction.type = :type', { type });
    }

    const total = await queryBuilder.getCount();
    const transactions = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { transactions, total, page, limit };
  }
}
