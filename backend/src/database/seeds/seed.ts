import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../users/user.entity';
import { Account, CurrencyType } from '../../accounts/account.entity';
import { Transaction } from '../../transactions/transaction.entity';
import { LedgerEntry } from '../../ledger/ledger-entry.entity';

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'admin',
  password: process.env.DB_PASSWORD || 'admin',
  database: process.env.DB_DATABASE || 'banking',
  entities: [User, Account, Transaction, LedgerEntry],
  synchronize: false,
});

async function seed() {
  try {
    await dataSource.initialize();
    console.log('Data Source has been initialized!');

    const userRepository = dataSource.getRepository(User);
    const accountRepository = dataSource.getRepository(Account);

    // Define test users
    const testUsers = [
      { email: 'alice@example.com', password: 'password123', firstName: 'Alice', lastName: 'Johnson' },
      { email: 'bob@example.com', password: 'password123', firstName: 'Bob', lastName: 'Smith' },
      { email: 'charlie@example.com', password: 'password123', firstName: 'Charlie', lastName: 'Brown' },
    ];

    console.log('Creating test users...');

    for (const userData of testUsers) {
      // Check if user already exists
      const existingUser = await userRepository.findOne({
        where: { email: userData.email },
      });

      if (existingUser) {
        console.log(`User ${userData.email} already exists. Skipping...`);
        continue;
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      // Create user
      const user = userRepository.create({
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
      });

      const savedUser = await userRepository.save(user);
      console.log(`Created user: ${savedUser.email}`);

      // Create USD account
      const usdAccount = accountRepository.create({
        userId: savedUser.id,
        currency: CurrencyType.USD,
        balance: 1000.00,
      });
      await accountRepository.save(usdAccount);
      console.log(`Created USD account for ${savedUser.email} with balance $1000.00`);

      // Create EUR account
      const eurAccount = accountRepository.create({
        userId: savedUser.id,
        currency: CurrencyType.EUR,
        balance: 500.00,
      });
      await accountRepository.save(eurAccount);
      console.log(`Created EUR account for ${savedUser.email} with balance €500.00`);
    }

    console.log('Seed completed successfully!');
    console.log('\nTest users credentials:');
    testUsers.forEach((user) => {
      console.log(`  Email: ${user.email} | Password: ${user.password}`);
    });

  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

seed();
