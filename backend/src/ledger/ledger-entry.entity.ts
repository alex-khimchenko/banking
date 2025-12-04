import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Account } from '../accounts/account.entity';
import { Transaction } from '../transactions/transaction.entity';

@Entity('ledger')
export class LedgerEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  accountId: string;

  @ManyToOne(() => Account, account => account.ledgerEntries)
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @Column()
  transactionId: string;

  @ManyToOne(() => Transaction, transaction => transaction.ledgerEntries)
  @JoinColumn({ name: 'transactionId' })
  transaction: Transaction;

  @Column('decimal', { precision: 12, scale: 2 })
  amount: number;

  @Column('decimal', { precision: 12, scale: 2 })
  amountUsd: number;

  @Column('decimal', { precision: 12, scale: 2 })
  openingBalance: number;

  @Column('decimal', { precision: 12, scale: 2 })
  closingBalance: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;
}
