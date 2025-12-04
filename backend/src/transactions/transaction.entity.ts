import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { LedgerEntry } from '../ledger/ledger-entry.entity';

export enum TransactionType {
  TRANSFER = 'transfer',
  EXCHANGE = 'exchange',
}

export enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  type: TransactionType;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status: TransactionStatus;

  @Column()
  initiatorUserId: string;

  @Column('decimal', { precision: 12, scale: 2 })
  amount: number;

  @Column()
  currency: string;

  // For transfers: recipient user ID
  @Column({ nullable: true })
  recipientUserId: string;

  // For exchanges: target currency
  @Column({ nullable: true })
  targetCurrency: string;

  // For exchanges: converted amount
  @Column('decimal', { precision: 12, scale: 2, nullable: true })
  convertedAmount: number;

  // Exchange rate used
  @Column('decimal', { precision: 10, scale: 6, nullable: true })
  exchangeRate: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => LedgerEntry, ledgerEntry => ledgerEntry.transaction)
  ledgerEntries: LedgerEntry[];
}
