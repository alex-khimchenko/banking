import 'reflect-metadata';
import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import { LedgerService } from '../src/ledger/ledger.service';

describe('LedgerService', () => {
  let ledgerService: LedgerService;
  let ledgerRepository: any;

  beforeEach(() => {
    // Mock Repository
    ledgerRepository = {
      create: mock.fn(),
      save: mock.fn(),
      find: mock.fn(),
      getRepository: mock.fn(),
    };

    ledgerService = new LedgerService(ledgerRepository);
  });

  describe('createEntries', () => {
    it('should create ledger entries when they balance to zero', async () => {
      const entries = [
        {
          accountId: 'account1',
          transactionId: 'trans1',
          amount: -100,
          amountUsd: -100,
          openingBalance: 200,
          closingBalance: 100,
          description: 'Debit',
        },
        {
          accountId: 'account2',
          transactionId: 'trans1',
          amount: 100,
          amountUsd: 100,
          openingBalance: 50,
          closingBalance: 150,
          description: 'Credit',
        },
      ];

      const mockCreatedEntries = [
        { id: 'entry1', ...entries[0] },
        { id: 'entry2', ...entries[1] },
      ];

      ledgerRepository.create.mock.mockImplementation((data) => data);
      ledgerRepository.save.mock.mockImplementation(() => Promise.resolve(mockCreatedEntries));

      const result = await ledgerService.createEntries(entries);

      assert.deepStrictEqual(result, mockCreatedEntries);
      assert.strictEqual(ledgerRepository.create.mock.calls.length, 2);
      assert.strictEqual(ledgerRepository.save.mock.calls.length, 1);
    });

    it('should accept entries that balance within floating point tolerance (0.01)', async () => {
      const entries = [
        {
          accountId: 'account1',
          transactionId: 'trans1',
          amount: -100,
          amountUsd: -100.005,
          openingBalance: 200,
          closingBalance: 100,
          description: 'Debit',
        },
        {
          accountId: 'account2',
          transactionId: 'trans1',
          amount: 100,
          amountUsd: 100.005,
          openingBalance: 50,
          closingBalance: 150,
          description: 'Credit',
        },
      ];

      ledgerRepository.create.mock.mockImplementation((data) => data);
      ledgerRepository.save.mock.mockImplementation(() => Promise.resolve([]));

      await ledgerService.createEntries(entries);

      assert.strictEqual(ledgerRepository.save.mock.calls.length, 1);
    });

    it('should throw BadRequestException when entries do not balance', async () => {
      const entries = [
        {
          accountId: 'account1',
          transactionId: 'trans1',
          amount: -100,
          amountUsd: -100,
          openingBalance: 200,
          closingBalance: 100,
          description: 'Debit',
        },
        {
          accountId: 'account2',
          transactionId: 'trans1',
          amount: 50,
          amountUsd: 50,
          openingBalance: 50,
          closingBalance: 100,
          description: 'Credit',
        },
      ];

      await assert.rejects(
        async () => {
          await ledgerService.createEntries(entries);
        },
        {
          name: 'BadRequestException',
          message: /Ledger entries must balance/,
        }
      );
    });

    it('should throw BadRequestException when sum exceeds tolerance', async () => {
      const entries = [
        {
          accountId: 'account1',
          transactionId: 'trans1',
          amount: -100,
          amountUsd: -100,
          openingBalance: 200,
          closingBalance: 100,
          description: 'Debit',
        },
        {
          accountId: 'account2',
          transactionId: 'trans1',
          amount: 100,
          amountUsd: 100.02,
          openingBalance: 50,
          closingBalance: 150,
          description: 'Credit',
        },
      ];

      await assert.rejects(
        async () => {
          await ledgerService.createEntries(entries);
        },
        {
          name: 'BadRequestException',
        }
      );
    });

    it('should work with EntityManager when provided', async () => {
      const entries = [
        {
          accountId: 'account1',
          transactionId: 'trans1',
          amount: -50,
          amountUsd: -50,
          openingBalance: 150,
          closingBalance: 100,
          description: 'Debit',
        },
        {
          accountId: 'account2',
          transactionId: 'trans1',
          amount: 50,
          amountUsd: 50,
          openingBalance: 75,
          closingBalance: 125,
          description: 'Credit',
        },
      ];

      const mockManager = {
        getRepository: mock.fn(() => ({
          create: mock.fn((data) => data),
          save: mock.fn(() => Promise.resolve([])),
        })),
      };

      await ledgerService.createEntries(entries, mockManager as any);

      assert.strictEqual(mockManager.getRepository.mock.calls.length, 1);
    });

    it('should handle multiple entries (more than 2)', async () => {
      const entries = [
        {
          accountId: 'account1',
          transactionId: 'trans1',
          amount: -100,
          amountUsd: -100,
          openingBalance: 300,
          closingBalance: 200,
          description: 'Debit 1',
        },
        {
          accountId: 'account2',
          transactionId: 'trans1',
          amount: -50,
          amountUsd: -50,
          openingBalance: 150,
          closingBalance: 100,
          description: 'Debit 2',
        },
        {
          accountId: 'account3',
          transactionId: 'trans1',
          amount: 150,
          amountUsd: 150,
          openingBalance: 50,
          closingBalance: 200,
          description: 'Credit',
        },
      ];

      ledgerRepository.create.mock.mockImplementation((data) => data);
      ledgerRepository.save.mock.mockImplementation(() => Promise.resolve([]));

      await ledgerService.createEntries(entries);

      assert.strictEqual(ledgerRepository.create.mock.calls.length, 3);
    });
  });

  describe('findByTransactionId', () => {
    it('should return ledger entries for a transaction with account relations', async () => {
      const transactionId = 'trans123';
      const mockEntries = [
        {
          id: 'entry1',
          accountId: 'account1',
          transactionId,
          amount: -100,
          amountUsd: -100,
          account: { id: 'account1', currency: 'USD' },
        },
        {
          id: 'entry2',
          accountId: 'account2',
          transactionId,
          amount: 100,
          amountUsd: 100,
          account: { id: 'account2', currency: 'USD' },
        },
      ];

      ledgerRepository.find.mock.mockImplementation(() => Promise.resolve(mockEntries));

      const result = await ledgerService.findByTransactionId(transactionId);

      assert.deepStrictEqual(result, mockEntries);
      assert.strictEqual(ledgerRepository.find.mock.calls.length, 1);
      assert.deepStrictEqual(ledgerRepository.find.mock.calls[0].arguments[0], {
        where: { transactionId },
        relations: ['account'],
      });
    });

    it('should return empty array when no entries found', async () => {
      ledgerRepository.find.mock.mockImplementation(() => Promise.resolve([]));

      const result = await ledgerService.findByTransactionId('nonexistent');

      assert.deepStrictEqual(result, []);
    });
  });

  describe('findByAccountId', () => {
    it('should return ledger entries for an account ordered by creation date', async () => {
      const accountId = 'account123';
      const mockEntries = [
        {
          id: 'entry2',
          accountId,
          transactionId: 'trans2',
          amount: 50,
          amountUsd: 50,
          createdAt: new Date('2024-01-02'),
        },
        {
          id: 'entry1',
          accountId,
          transactionId: 'trans1',
          amount: -100,
          amountUsd: -100,
          createdAt: new Date('2024-01-01'),
        },
      ];

      ledgerRepository.find.mock.mockImplementation(() => Promise.resolve(mockEntries));

      const result = await ledgerService.findByAccountId(accountId);

      assert.deepStrictEqual(result, mockEntries);
      assert.strictEqual(ledgerRepository.find.mock.calls.length, 1);
      assert.deepStrictEqual(ledgerRepository.find.mock.calls[0].arguments[0], {
        where: { accountId },
        order: { createdAt: 'DESC' },
      });
    });

    it('should return empty array when no entries found', async () => {
      ledgerRepository.find.mock.mockImplementation(() => Promise.resolve([]));

      const result = await ledgerService.findByAccountId('nonexistent');

      assert.deepStrictEqual(result, []);
    });
  });
});
