import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { User } from '../users/user.entity';
import { Account } from '../accounts/account.entity';
import { Transaction } from '../transactions/transaction.entity';
import { LedgerEntry } from '../ledger/ledger-entry.entity';

config();

const configService = new ConfigService();

export default new DataSource({
  type: 'postgres',
  host: configService.get('DB_HOST'),
  port: configService.get('DB_PORT'),
  username: configService.get('DB_USERNAME'),
  password: configService.get('DB_PASSWORD'),
  database: configService.get('DB_DATABASE'),
  entities: [User, Account, Transaction, LedgerEntry],
    migrations: [
        process.env.NODE_ENV === 'production'
            ? 'dist/database/migrations/*.js'
            : 'src/database/migrations/*.ts',
    ],  synchronize: false,
});

export const typeOrmConfig = {
    type: 'postgres' as const,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    entities: [
        process.env.NODE_ENV === 'production'
            ? 'dist/**/*.entity.js'
            : 'src/**/*.entity.ts',
    ],
    migrations: [
        process.env.NODE_ENV === 'production'
            ? 'dist/database/migrations/*.js'
            : 'src/database/migrations/*.ts',
    ],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
};