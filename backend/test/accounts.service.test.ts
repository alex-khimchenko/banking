import 'reflect-metadata';
import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import { AccountsService } from '../src/accounts/accounts.service';
import { CurrencyType } from '../src/accounts/account.entity';

describe('AccountsService', () => {
  let accountsService: AccountsService;
  let accountsRepository: any;

  beforeEach(() => {
    // Mock Repository
    accountsRepository = {
      find: mock.fn(),
      findOne: mock.fn(),
      create: mock.fn(),
      save: mock.fn(),
      increment: mock.fn(),
      decrement: mock.fn(),
    };

    accountsService = new AccountsService(accountsRepository);
  });

  describe('findByUserId', () => {
    it('should return all accounts for a user ordered by currency', async () => {
      const userId = 'user123';
      const mockAccounts = [
        { id: '1', userId, currency: CurrencyType.EUR, balance: 500 },
        { id: '2', userId, currency: CurrencyType.USD, balance: 1000 },
      ];

      accountsRepository.find.mock.mockImplementation(() => Promise.resolve(mockAccounts));

      const result = await accountsService.findByUserId(userId);

      assert.deepStrictEqual(result, mockAccounts);
      assert.strictEqual(accountsRepository.find.mock.calls.length, 1);
      assert.deepStrictEqual(accountsRepository.find.mock.calls[0].arguments[0], {
        where: { userId },
        order: { currency: 'ASC' },
      });
    });

    it('should return empty array when user has no accounts', async () => {
      accountsRepository.find.mock.mockImplementation(() => Promise.resolve([]));

      const result = await accountsService.findByUserId('nonexistent');

      assert.deepStrictEqual(result, []);
    });
  });

  describe('findById', () => {
    it('should return account when found', async () => {
      const mockAccount = {
        id: 'account123',
        userId: 'user123',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(mockAccount));

      const result = await accountsService.findById('account123');

      assert.deepStrictEqual(result, mockAccount);
      assert.strictEqual(accountsRepository.findOne.mock.calls.length, 1);
    });

    it('should throw NotFoundException when account not found', async () => {
      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(null));

      await assert.rejects(
        async () => {
          await accountsService.findById('nonexistent');
        },
        {
          name: 'NotFoundException',
          message: 'Account not found',
        }
      );
    });
  });

  describe('findByUserIdAndCurrency', () => {
    it('should return account when found by user and currency', async () => {
      const mockAccount = {
        id: 'account123',
        userId: 'user123',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(mockAccount));

      const result = await accountsService.findByUserIdAndCurrency('user123', CurrencyType.USD);

      assert.deepStrictEqual(result, mockAccount);
      assert.strictEqual(accountsRepository.findOne.mock.calls.length, 1);
      assert.deepStrictEqual(accountsRepository.findOne.mock.calls[0].arguments[0], {
        where: { userId: 'user123', currency: CurrencyType.USD },
      });
    });

    it('should throw NotFoundException when account not found', async () => {
      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(null));

      await assert.rejects(
        async () => {
          await accountsService.findByUserIdAndCurrency('user123', CurrencyType.EUR);
        },
        {
          name: 'NotFoundException',
          message: 'EUR account not found for user',
        }
      );
    });
  });

  describe('getBalance', () => {
    it('should return account balance as number', async () => {
      const mockAccount = {
        id: 'account123',
        userId: 'user123',
        currency: CurrencyType.USD,
        balance: 1000.50,
      };

      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(mockAccount));

      const result = await accountsService.getBalance('account123');

      assert.strictEqual(result, 1000.50);
    });

    it('should throw NotFoundException when account not found', async () => {
      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(null));

      await assert.rejects(
        async () => {
          await accountsService.getBalance('nonexistent');
        },
        {
          name: 'NotFoundException',
        }
      );
    });
  });

  describe('create', () => {
    it('should create and return new account', async () => {
      const accountData = {
        userId: 'user123',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      const createdAccount = {
        id: 'account123',
        ...accountData,
      };

      accountsRepository.create.mock.mockImplementation((data) => data);
      accountsRepository.save.mock.mockImplementation(() => Promise.resolve(createdAccount));

      const result = await accountsService.create(accountData);

      assert.deepStrictEqual(result, createdAccount);
      assert.strictEqual(accountsRepository.create.mock.calls.length, 1);
      assert.strictEqual(accountsRepository.save.mock.calls.length, 1);
    });
  });

  describe('updateBalance', () => {
    it('should update and return account with new balance', async () => {
      const mockAccount = {
        id: 'account123',
        userId: 'user123',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      const updatedAccount = {
        ...mockAccount,
        balance: 1500,
      };

      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(mockAccount));
      accountsRepository.save.mock.mockImplementation(() => Promise.resolve(updatedAccount));

      const result = await accountsService.updateBalance('account123', 1500);

      assert.strictEqual(result.balance, 1500);
      assert.strictEqual(accountsRepository.save.mock.calls.length, 1);
    });

    it('should throw NotFoundException when account not found', async () => {
      accountsRepository.findOne.mock.mockImplementation(() => Promise.resolve(null));

      await assert.rejects(
        async () => {
          await accountsService.updateBalance('nonexistent', 1500);
        },
        {
          name: 'NotFoundException',
        }
      );
    });
  });

  describe('incrementBalance', () => {
    it('should increment account balance by specified amount', async () => {
      accountsRepository.increment.mock.mockImplementation(() => Promise.resolve());

      await accountsService.incrementBalance('account123', 500);

      assert.strictEqual(accountsRepository.increment.mock.calls.length, 1);
      assert.deepStrictEqual(accountsRepository.increment.mock.calls[0].arguments[0], {
        id: 'account123',
      });
      assert.strictEqual(accountsRepository.increment.mock.calls[0].arguments[1], 'balance');
      assert.strictEqual(accountsRepository.increment.mock.calls[0].arguments[2], 500);
    });

    it('should handle decimal amounts', async () => {
      accountsRepository.increment.mock.mockImplementation(() => Promise.resolve());

      await accountsService.incrementBalance('account123', 123.45);

      assert.strictEqual(accountsRepository.increment.mock.calls[0].arguments[2], 123.45);
    });
  });

  describe('decrementBalance', () => {
    it('should decrement account balance by specified amount', async () => {
      accountsRepository.decrement.mock.mockImplementation(() => Promise.resolve());

      await accountsService.decrementBalance('account123', 200);

      assert.strictEqual(accountsRepository.decrement.mock.calls.length, 1);
      assert.deepStrictEqual(accountsRepository.decrement.mock.calls[0].arguments[0], {
        id: 'account123',
      });
      assert.strictEqual(accountsRepository.decrement.mock.calls[0].arguments[1], 'balance');
      assert.strictEqual(accountsRepository.decrement.mock.calls[0].arguments[2], 200);
    });

    it('should handle decimal amounts', async () => {
      accountsRepository.decrement.mock.mockImplementation(() => Promise.resolve());

      await accountsService.decrementBalance('account123', 50.75);

      assert.strictEqual(accountsRepository.decrement.mock.calls[0].arguments[2], 50.75);
    });
  });
});
