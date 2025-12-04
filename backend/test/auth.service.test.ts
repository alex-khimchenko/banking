import 'reflect-metadata';
import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert';
import { AuthService } from '../src/auth/auth.service';
import * as bcrypt from 'bcrypt';
import { CurrencyType } from '../src/accounts/account.entity';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: any;
  let accountsService: any;
  let jwtService: any;

  beforeEach(() => {
    // Mock UsersService
    usersService = {
      findByEmail: mock.fn(),
      create: mock.fn(),
    };

    // Mock AccountsService
    accountsService = {
      create: mock.fn(),
    };

    // Mock JwtService
    jwtService = {
      sign: mock.fn(),
    };

    authService = new AuthService(usersService, accountsService, jwtService);
  });

  describe('validateUser', () => {
    it('should return user without password when credentials are valid', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const hashedPassword = await bcrypt.hash(password, 10);
      const mockUser = {
        id: '1',
        email,
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Doe',
      };

      usersService.findByEmail.mock.mockImplementation(() => Promise.resolve(mockUser));

      const result = await authService.validateUser(email, password);

      assert.strictEqual(result.id, mockUser.id);
      assert.strictEqual(result.email, mockUser.email);
      assert.strictEqual(result.firstName, mockUser.firstName);
      assert.strictEqual(result.lastName, mockUser.lastName);
      assert.strictEqual(result.password, undefined);
    });

    it('should return null when user is not found', async () => {
      usersService.findByEmail.mock.mockImplementation(() => Promise.resolve(null));

      const result = await authService.validateUser('nonexistent@example.com', 'password');

      assert.strictEqual(result, null);
    });

    it('should return null when password is incorrect', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        password: await bcrypt.hash('correctpassword', 10),
        firstName: 'John',
        lastName: 'Doe',
      };

      usersService.findByEmail.mock.mockImplementation(() => Promise.resolve(mockUser));

      const result = await authService.validateUser('test@example.com', 'wrongpassword');

      assert.strictEqual(result, null);
    });
  });

  describe('login', () => {
    it('should return access token and user data', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
      };
      const mockToken = 'mock.jwt.token';

      jwtService.sign.mock.mockImplementation(() => mockToken);

      const result = await authService.login(mockUser);

      assert.strictEqual(result.access_token, mockToken);
      assert.strictEqual(result.user.id, mockUser.id);
      assert.strictEqual(result.user.email, mockUser.email);
      assert.strictEqual(result.user.firstName, mockUser.firstName);
      assert.strictEqual(result.user.lastName, mockUser.lastName);
      assert.strictEqual(jwtService.sign.mock.calls.length, 1);
      assert.deepStrictEqual(jwtService.sign.mock.calls[0].arguments[0], {
        email: mockUser.email,
        sub: mockUser.id,
      });
    });
  });

  describe('register', () => {
    it('should create user with USD and EUR accounts and return login response', async () => {
      const email = 'newuser@example.com';
      const password = 'password123';
      const firstName = 'Jane';
      const lastName = 'Smith';
      const mockUser = {
        id: '2',
        email,
        firstName,
        lastName,
      };
      const mockToken = 'mock.jwt.token';

      usersService.findByEmail.mock.mockImplementation(() => Promise.resolve(null));
      usersService.create.mock.mockImplementation(() => Promise.resolve(mockUser));
      accountsService.create.mock.mockImplementation(() => Promise.resolve({}));
      jwtService.sign.mock.mockImplementation(() => mockToken);

      const result = await authService.register(email, password, firstName, lastName);

      assert.strictEqual(result.access_token, mockToken);
      assert.strictEqual(result.user.id, mockUser.id);
      
      // Verify user was created with hashed password
      assert.strictEqual(usersService.create.mock.calls.length, 1);
      const createUserArgs = usersService.create.mock.calls[0].arguments[0];
      assert.strictEqual(createUserArgs.email, email);
      assert.strictEqual(createUserArgs.firstName, firstName);
      assert.strictEqual(createUserArgs.lastName, lastName);
      assert.notStrictEqual(createUserArgs.password, password); // Should be hashed

      // Verify USD account was created with $1000
      assert.strictEqual(accountsService.create.mock.calls[0].arguments[0].userId, mockUser.id);
      assert.strictEqual(accountsService.create.mock.calls[0].arguments[0].currency, CurrencyType.USD);
      assert.strictEqual(accountsService.create.mock.calls[0].arguments[0].balance, 1000.00);

      // Verify EUR account was created with €500
      assert.strictEqual(accountsService.create.mock.calls[1].arguments[0].userId, mockUser.id);
      assert.strictEqual(accountsService.create.mock.calls[1].arguments[0].currency, CurrencyType.EUR);
      assert.strictEqual(accountsService.create.mock.calls[1].arguments[0].balance, 500.00);
    });

    it('should throw ConflictException when user already exists', async () => {
      const existingUser = {
        id: '1',
        email: 'existing@example.com',
        password: 'hashedpassword',
        firstName: 'Existing',
        lastName: 'User',
      };

      usersService.findByEmail.mock.mockImplementation(() => Promise.resolve(existingUser));

      await assert.rejects(
        async () => {
          await authService.register(existingUser.email, 'password', 'New', 'User');
        },
        {
          name: 'ConflictException',
          message: 'User with this email already exists',
        }
      );
    });
  });
});
