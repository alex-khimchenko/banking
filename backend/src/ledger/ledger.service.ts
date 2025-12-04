import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, EntityManager } from 'typeorm';
import { LedgerEntry } from './ledger-entry.entity';

interface CreateLedgerEntryDto {
  accountId: string;
  transactionId: string;
  amount: number;
  amountUsd: number;
  openingBalance: number;
  closingBalance: number;
  description?: string;
}

@Injectable()
export class LedgerService {
  constructor(
    @InjectRepository(LedgerEntry)
    private ledgerRepository: Repository<LedgerEntry>,
  ) {}

  async createEntries(entries: CreateLedgerEntryDto[], manager?: EntityManager): Promise<LedgerEntry[]> {
    // Validate that entries balance (sum = 0) using USD amounts
    const sum = entries.reduce((acc, entry) => acc + Number(entry.amountUsd), 0);
    
    // Allow for small floating point errors (within 0.01)
    if (Math.abs(sum) > 0.01) {
      throw new BadRequestException(
        `Ledger entries must balance (sum must equal zero). Current sum: ${sum}`,
      );
    }

    const repository = manager ? manager.getRepository(LedgerEntry) : this.ledgerRepository;
    
    const ledgerEntries = entries.map(entry =>
      repository.create(entry),
    );

    return repository.save(ledgerEntries);
  }

  async findByTransactionId(transactionId: string): Promise<LedgerEntry[]> {
    return this.ledgerRepository.find({
      where: { transactionId },
      relations: ['account'],
    });
  }

  async findByAccountId(accountId: string): Promise<LedgerEntry[]> {
    return this.ledgerRepository.find({
      where: { accountId },
      order: { createdAt: 'DESC' },
    });
  }
}
