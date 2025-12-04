import 'reflect-metadata';
import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import { TransactionsService } from '../src/transactions/transactions.service';
import { CurrencyType } from '../src/accounts/account.entity';
import { TransactionType, TransactionStatus } from '../src/transactions/transaction.entity';

describe('TransactionsService', () => {
  let transactionsService: TransactionsService;
  let transactionsRepository: any;
  let accountsService: any;
  let ledgerService: any;
  let dataSource: any;

  beforeEach(() => {
    // Mock QueryBuilder
    const mockQueryBuilder = {
      where: mock.fn(function() { return this; }),
      andWhere: mock.fn(function() { return this; }),
      leftJoinAndSelect: mock.fn(function() { return this; }),
      orderBy: mock.fn(function() { return this; }),
      skip: mock.fn(function() { return this; }),
      take: mock.fn(function() { return this; }),
      getCount: mock.fn(() => Promise.resolve(0)),
      getMany: mock.fn(() => Promise.resolve([])),
    };

    // Mock Repository
    transactionsRepository = {
      find: mock.fn(),
      createQueryBuilder: mock.fn(() => mockQueryBuilder),
    };

    // Mock AccountsService
    accountsService = {
      findByUserIdAndCurrency: mock.fn(),
    };

    // Mock LedgerService
    ledgerService = {
      createEntries: mock.fn(),
    };

    // Mock DataSource with transaction support
    dataSource = {
      transaction: mock.fn(),
    };

    transactionsService = new TransactionsService(
      transactionsRepository,
      accountsService,
      ledgerService,
      dataSource
    );
  });

  describe('transfer', () => {
    it('should successfully transfer funds between users', async () => {
      const initiatorUserId = 'user1';
      const recipientUserId = 'user2';
      const currency = CurrencyType.USD;
      const amount = 100;

      const senderAccount = {
        id: 'account1',
        userId: initiatorUserId,
        currency,
        balance: 1000,
      };

      const recipientAccount = {
        id: 'account2',
        userId: recipientUserId,
        currency,
        balance: 500,
      };

      const savedTransaction = {
        id: 'trans1',
        type: TransactionType.TRANSFER,
        status: TransactionStatus.COMPLETED,
        initiatorUserId,
        recipientUserId,
        amount,
        currency,
      };

      // Mock transaction manager
      let findOneCallCount = 0;
      let saveCallCount = 0;
      const mockManager = {
        findOne: mock.fn(() => {
          findOneCallCount++;
          if (findOneCallCount === 1) return Promise.resolve(senderAccount);
          if (findOneCallCount === 2) return Promise.resolve(recipientAccount);
          return Promise.resolve(null);
        }),
        create: mock.fn((entity, data) => ({ ...data })),
        save: mock.fn(() => {
          saveCallCount++;
          if (saveCallCount === 1) return Promise.resolve({ ...savedTransaction, status: TransactionStatus.PENDING });
          if (saveCallCount === 2) return Promise.resolve(senderAccount);
          if (saveCallCount === 3) return Promise.resolve(recipientAccount);
          if (saveCallCount === 4) return Promise.resolve(savedTransaction);
          return Promise.resolve(savedTransaction);
        }),
      };

      ledgerService.createEntries.mock.mockImplementation(() => Promise.resolve([]));

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      const result = await transactionsService.transfer(
        initiatorUserId,
        recipientUserId,
        currency,
        amount
      );

      assert.strictEqual(result.status, TransactionStatus.COMPLETED);
      assert.strictEqual(dataSource.transaction.mock.calls.length, 1);
    });

    it('should throw BadRequestException for negative amount', async () => {
      await assert.rejects(
        async () => {
          await transactionsService.transfer('user1', 'user2', CurrencyType.USD, -50);
        },
        {
          name: 'BadRequestException',
          message: 'Amount must be positive',
        }
      );
    });

    it('should throw BadRequestException for zero amount', async () => {
      await assert.rejects(
        async () => {
          await transactionsService.transfer('user1', 'user2', CurrencyType.USD, 0);
        },
        {
          name: 'BadRequestException',
          message: 'Amount must be positive',
        }
      );
    });

    it('should throw NotFoundException when sender account not found', async () => {
      const mockManager = {
        findOne: mock.fn(() => Promise.resolve(null)),
      };

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await assert.rejects(
        async () => {
          await transactionsService.transfer('user1', 'user2', CurrencyType.USD, 100);
        },
        {
          name: 'NotFoundException',
          message: /Sender .* account not found/,
        }
      );
    });

    it('should throw BadRequestException when insufficient funds', async () => {
      const senderAccount = {
        id: 'account1',
        userId: 'user1',
        currency: CurrencyType.USD,
        balance: 50,
      };

      const mockManager = {
        findOne: mock.fn(() => Promise.resolve(senderAccount)),
      };

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await assert.rejects(
        async () => {
          await transactionsService.transfer('user1', 'user2', CurrencyType.USD, 100);
        },
        {
          name: 'BadRequestException',
          message: 'Insufficient funds',
        }
      );
    });

    it('should throw NotFoundException when recipient account not found', async () => {
      const senderAccount = {
        id: 'account1',
        userId: 'user1',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      let findOneCallCount = 0;
      const mockManager = {
        findOne: mock.fn(() => {
          findOneCallCount++;
          if (findOneCallCount === 1) return Promise.resolve(senderAccount);
          return Promise.resolve(null);
        }),
      };

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await assert.rejects(
        async () => {
          await transactionsService.transfer('user1', 'user2', CurrencyType.USD, 100);
        },
        {
          name: 'NotFoundException',
          message: /Recipient .* account not found/,
        }
      );
    });

    it('should round amount to 2 decimal places', async () => {
      const senderAccount = {
        id: 'account1',
        userId: 'user1',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      const recipientAccount = {
        id: 'account2',
        userId: 'user2',
        currency: CurrencyType.USD,
        balance: 500,
      };

      let findOneCallCount = 0;
      const mockManager = {
        findOne: mock.fn(() => {
          findOneCallCount++;
          if (findOneCallCount === 1) return Promise.resolve(senderAccount);
          return Promise.resolve(recipientAccount);
        }),
        create: mock.fn((entity, data) => ({ ...data })),
        save: mock.fn(() => Promise.resolve({ id: 'trans1', status: TransactionStatus.COMPLETED })),
      };

      ledgerService.createEntries.mock.mockImplementation(() => Promise.resolve([]));

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await transactionsService.transfer('user1', 'user2', CurrencyType.USD, 100.999);

      // Verify that ledger entries use rounded amount
      const ledgerCall = ledgerService.createEntries.mock.calls[0];
      const entries = ledgerCall.arguments[0];
      assert.strictEqual(Math.abs(entries[0].amount), 101);
    });
  });

  describe('exchange', () => {
    it('should successfully exchange USD to EUR', async () => {
      const userId = 'user1';
      const amount = 100;

      const usdAccount = {
        id: 'account1',
        userId,
        currency: CurrencyType.USD,
        balance: 1000,
      };

      const eurAccount = {
        id: 'account2',
        userId,
        currency: CurrencyType.EUR,
        balance: 500,
      };

      let findOneCallCount = 0;
      const mockManager = {
        findOne: mock.fn(() => {
          findOneCallCount++;
          if (findOneCallCount === 1) return Promise.resolve(usdAccount);
          return Promise.resolve(eurAccount);
        }),
        create: mock.fn((entity, data) => ({ ...data })),
        save: mock.fn(() => Promise.resolve({ id: 'trans1', status: TransactionStatus.COMPLETED })),
      };

      ledgerService.createEntries.mock.mockImplementation(() => Promise.resolve([]));

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      const result = await transactionsService.exchange(
        userId,
        CurrencyType.USD,
        CurrencyType.EUR,
        amount
      );

      assert.strictEqual(result.status, TransactionStatus.COMPLETED);
      assert.strictEqual(dataSource.transaction.mock.calls.length, 1);
    });

    it('should successfully exchange EUR to USD', async () => {
      const userId = 'user1';
      const amount = 100;

      const eurAccount = {
        id: 'account1',
        userId,
        currency: CurrencyType.EUR,
        balance: 500,
      };

      const usdAccount = {
        id: 'account2',
        userId,
        currency: CurrencyType.USD,
        balance: 1000,
      };

      let findOneCallCount = 0;
      const mockManager = {
        findOne: mock.fn(() => {
          findOneCallCount++;
          if (findOneCallCount === 1) return Promise.resolve(eurAccount);
          return Promise.resolve(usdAccount);
        }),
        create: mock.fn((entity, data) => ({ ...data })),
        save: mock.fn(() => Promise.resolve({ id: 'trans1', status: TransactionStatus.COMPLETED })),
      };

      ledgerService.createEntries.mock.mockImplementation(() => Promise.resolve([]));

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      const result = await transactionsService.exchange(
        userId,
        CurrencyType.EUR,
        CurrencyType.USD,
        amount
      );

      assert.strictEqual(result.status, TransactionStatus.COMPLETED);
    });

    it('should throw BadRequestException for negative amount', async () => {
      await assert.rejects(
        async () => {
          await transactionsService.exchange('user1', CurrencyType.USD, CurrencyType.EUR, -50);
        },
        {
          name: 'BadRequestException',
          message: 'Amount must be positive',
        }
      );
    });

    it('should throw BadRequestException when exchanging to same currency', async () => {
      await assert.rejects(
        async () => {
          await transactionsService.exchange('user1', CurrencyType.USD, CurrencyType.USD, 100);
        },
        {
          name: 'BadRequestException',
          message: 'Cannot exchange to the same currency',
        }
      );
    });

    it('should throw NotFoundException when source account not found', async () => {
      const mockManager = {
        findOne: mock.fn(() => Promise.resolve(null)),
      };

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await assert.rejects(
        async () => {
          await transactionsService.exchange('user1', CurrencyType.USD, CurrencyType.EUR, 100);
        },
        {
          name: 'NotFoundException',
          message: /USD account not found/,
        }
      );
    });

    it('should throw BadRequestException when insufficient funds for exchange', async () => {
      const sourceAccount = {
        id: 'account1',
        userId: 'user1',
        currency: CurrencyType.USD,
        balance: 50,
      };

      const mockManager = {
        findOne: mock.fn(() => Promise.resolve(sourceAccount)),
      };

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await assert.rejects(
        async () => {
          await transactionsService.exchange('user1', CurrencyType.USD, CurrencyType.EUR, 100);
        },
        {
          name: 'BadRequestException',
          message: 'Insufficient funds',
        }
      );
    });

    it('should throw NotFoundException when target account not found', async () => {
      const sourceAccount = {
        id: 'account1',
        userId: 'user1',
        currency: CurrencyType.USD,
        balance: 1000,
      };

      let findOneCallCount = 0;
      const mockManager = {
        findOne: mock.fn(() => {
          findOneCallCount++;
          if (findOneCallCount === 1) return Promise.resolve(sourceAccount);
          return Promise.resolve(null);
        }),
      };

      dataSource.transaction.mock.mockImplementation(async (callback) => {
        return callback(mockManager);
      });

      await assert.rejects(
        async () => {
          await transactionsService.exchange('user1', CurrencyType.USD, CurrencyType.EUR, 100);
        },
        {
          name: 'NotFoundException',
          message: /EUR account not found/,
        }
      );
    });
  });

  describe('findByUserId', () => {
    it('should return paginated transactions for a user', async () => {
      const userId = 'user1';
      const mockTransactions = [
        {
          id: 'trans1',
          type: TransactionType.TRANSFER,
          initiatorUserId: userId,
          amount: 100,
        },
        {
          id: 'trans2',
          type: TransactionType.EXCHANGE,
          initiatorUserId: userId,
          amount: 50,
        },
      ];

      const mockQueryBuilder = transactionsRepository.createQueryBuilder();
      mockQueryBuilder.getCount.mock.mockImplementation(() => Promise.resolve(2));
      mockQueryBuilder.getMany.mock.mockImplementation(() => Promise.resolve(mockTransactions));

      const result = await transactionsService.findByUserId(userId);

      assert.deepStrictEqual(result.transactions, mockTransactions);
      assert.strictEqual(result.total, 2);
      assert.strictEqual(result.page, 1);
      assert.strictEqual(result.limit, 10);
    });

    it('should filter by transaction type when provided', async () => {
      const userId = 'user1';
      const type = TransactionType.TRANSFER;
      const mockTransactions = [
        {
          id: 'trans1',
          type: TransactionType.TRANSFER,
          initiatorUserId: userId,
          amount: 100,
        },
      ];

      const mockQueryBuilder = transactionsRepository.createQueryBuilder();
      mockQueryBuilder.getCount.mock.mockImplementation(() => Promise.resolve(1));
      mockQueryBuilder.getMany.mock.mockImplementation(() => Promise.resolve(mockTransactions));

      const result = await transactionsService.findByUserId(userId, type);

      assert.strictEqual(mockQueryBuilder.andWhere.mock.calls.length, 1);
      assert.deepStrictEqual(result.transactions, mockTransactions);
    });

    it('should support pagination with page and limit', async () => {
      const userId = 'user1';
      const page = 2;
      const limit = 5;

      const mockQueryBuilder = transactionsRepository.createQueryBuilder();
      mockQueryBuilder.getCount.mock.mockImplementation(() => Promise.resolve(0));
      mockQueryBuilder.getMany.mock.mockImplementation(() => Promise.resolve([]));

      const result = await transactionsService.findByUserId(userId, undefined, page, limit);

      assert.strictEqual(mockQueryBuilder.skip.mock.calls[0].arguments[0], 5);
      assert.strictEqual(mockQueryBuilder.take.mock.calls[0].arguments[0], 5);
      assert.strictEqual(result.page, 2);
      assert.strictEqual(result.limit, 5);
    });

    it('should use default pagination values', async () => {
      const userId = 'user1';

      const mockQueryBuilder = transactionsRepository.createQueryBuilder();
      mockQueryBuilder.getCount.mock.mockImplementation(() => Promise.resolve(0));
      mockQueryBuilder.getMany.mock.mockImplementation(() => Promise.resolve([]));

      const result = await transactionsService.findByUserId(userId);

      assert.strictEqual(mockQueryBuilder.skip.mock.calls[0].arguments[0], 0);
      assert.strictEqual(mockQueryBuilder.take.mock.calls[0].arguments[0], 10);
      assert.strictEqual(result.page, 1);
      assert.strictEqual(result.limit, 10);
    });

    it('should return empty array when no transactions found', async () => {
      const mockQueryBuilder = transactionsRepository.createQueryBuilder();
      mockQueryBuilder.getCount.mock.mockImplementation(() => Promise.resolve(0));
      mockQueryBuilder.getMany.mock.mockImplementation(() => Promise.resolve([]));

      const result = await transactionsService.findByUserId('user1');

      assert.deepStrictEqual(result.transactions, []);
      assert.strictEqual(result.total, 0);
    });
  });
});
