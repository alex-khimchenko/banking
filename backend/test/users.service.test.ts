import 'reflect-metadata';
import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import { UsersService } from '../src/users/users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let usersRepository: any;

  beforeEach(() => {
    // Mock Repository
    usersRepository = {
      findOne: mock.fn(),
      create: mock.fn(),
      save: mock.fn(),
      find: mock.fn(),
    };

    usersService = new UsersService(usersRepository);
  });

  describe('findByEmail', () => {
    it('should return user when found by email', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        password: 'hashedpassword',
        firstName: 'John',
        lastName: 'Doe',
      };

      usersRepository.findOne.mock.mockImplementation(() => Promise.resolve(mockUser));

      const result = await usersService.findByEmail('test@example.com');

      assert.deepStrictEqual(result, mockUser);
      assert.strictEqual(usersRepository.findOne.mock.calls.length, 1);
      assert.deepStrictEqual(usersRepository.findOne.mock.calls[0].arguments[0], {
        where: { email: 'test@example.com' },
      });
    });

    it('should return null when user is not found', async () => {
      usersRepository.findOne.mock.mockImplementation(() => Promise.resolve(null));

      const result = await usersService.findByEmail('nonexistent@example.com');

      assert.strictEqual(result, null);
    });
  });

  describe('findById', () => {
    it('should return user when found by id', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        password: 'hashedpassword',
        firstName: 'John',
        lastName: 'Doe',
      };

      usersRepository.findOne.mock.mockImplementation(() => Promise.resolve(mockUser));

      const result = await usersService.findById('1');

      assert.deepStrictEqual(result, mockUser);
      assert.strictEqual(usersRepository.findOne.mock.calls.length, 1);
      assert.deepStrictEqual(usersRepository.findOne.mock.calls[0].arguments[0], {
        where: { id: '1' },
      });
    });

    it('should return null when user is not found', async () => {
      usersRepository.findOne.mock.mockImplementation(() => Promise.resolve(null));

      const result = await usersService.findById('999');

      assert.strictEqual(result, null);
    });
  });

  describe('create', () => {
    it('should create and return new user', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'hashedpassword',
        firstName: 'Jane',
        lastName: 'Smith',
      };

      const createdUser = {
        id: '2',
        ...userData,
      };

      usersRepository.create.mock.mockImplementation((data) => data);
      usersRepository.save.mock.mockImplementation(() => Promise.resolve(createdUser));

      const result = await usersService.create(userData);

      assert.deepStrictEqual(result, createdUser);
      assert.strictEqual(usersRepository.create.mock.calls.length, 1);
      assert.strictEqual(usersRepository.save.mock.calls.length, 1);
    });
  });

  describe('findAll', () => {
    it('should return all users without password field', async () => {
      const mockUsers = [
        {
          id: '1',
          email: 'user1@example.com',
          firstName: 'John',
          lastName: 'Doe',
        },
        {
          id: '2',
          email: 'user2@example.com',
          firstName: 'Jane',
          lastName: 'Smith',
        },
      ];

      usersRepository.find.mock.mockImplementation(() => Promise.resolve(mockUsers));

      const result = await usersService.findAll();

      assert.deepStrictEqual(result, mockUsers);
      assert.strictEqual(usersRepository.find.mock.calls.length, 1);
      assert.deepStrictEqual(usersRepository.find.mock.calls[0].arguments[0], {
        select: ['id', 'email', 'firstName', 'lastName'],
      });
    });

    it('should return empty array when no users exist', async () => {
      usersRepository.find.mock.mockImplementation(() => Promise.resolve([]));

      const result = await usersService.findAll();

      assert.deepStrictEqual(result, []);
    });
  });
});
