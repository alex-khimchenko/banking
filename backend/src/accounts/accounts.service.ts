import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account, CurrencyType } from './account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private accountsRepository: Repository<Account>,
  ) {}

  async findByUserId(userId: string): Promise<Account[]> {
    return this.accountsRepository.find({
      where: { userId },
      order: { currency: 'ASC' },
    });
  }

  async findById(id: string): Promise<Account> {
    const account = await this.accountsRepository.findOne({ where: { id } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    return account;
  }

  async findByUserIdAndCurrency(userId: string, currency: CurrencyType): Promise<Account> {
    const account = await this.accountsRepository.findOne({
      where: { userId, currency },
    });
    if (!account) {
      throw new NotFoundException(`${currency} account not found for user`);
    }
    return account;
  }

  async getBalance(accountId: string): Promise<number> {
    const account = await this.findById(accountId);
    return Number(account.balance);
  }

  async create(accountData: Partial<Account>): Promise<Account> {
    const account = this.accountsRepository.create(accountData);
    return this.accountsRepository.save(account);
  }

  async updateBalance(accountId: string, newBalance: number): Promise<Account> {
    const account = await this.findById(accountId);
    account.balance = newBalance;
    return this.accountsRepository.save(account);
  }

  async incrementBalance(accountId: string, amount: number): Promise<void> {
    await this.accountsRepository.increment({ id: accountId }, 'balance', amount);
  }

  async decrementBalance(accountId: string, amount: number): Promise<void> {
    await this.accountsRepository.decrement({ id: accountId }, 'balance', amount);
  }
}
