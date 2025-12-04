import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1733320800000 implements MigrationInterface {
  name = 'InitialSchema1733320800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "password" character varying NOT NULL,
        "firstName" character varying NOT NULL,
        "lastName" character varying NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);

    // Create accounts table
    await queryRunner.query(`
      CREATE TYPE "accounts_currency_enum" AS ENUM('USD', 'EUR')
    `);
    await queryRunner.query(`
      CREATE TABLE "accounts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "currency" "accounts_currency_enum" NOT NULL,
        "balance" numeric(12,2) NOT NULL DEFAULT '0',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_accounts" PRIMARY KEY ("id")
      )
    `);

    // Create transactions table
    await queryRunner.query(`
      CREATE TYPE "transactions_type_enum" AS ENUM('transfer', 'exchange')
    `);
    await queryRunner.query(`
      CREATE TYPE "transactions_status_enum" AS ENUM('pending', 'completed', 'failed')
    `);
    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" "transactions_type_enum" NOT NULL,
        "status" "transactions_status_enum" NOT NULL DEFAULT 'pending',
        "initiatorUserId" uuid NOT NULL,
        "amount" numeric(12,2) NOT NULL,
        "currency" character varying NOT NULL,
        "recipientUserId" uuid,
        "targetCurrency" character varying,
        "convertedAmount" numeric(12,2),
        "exchangeRate" numeric(10,6),
        "description" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_transactions" PRIMARY KEY ("id")
      )
    `);

    // Create ledger table
    await queryRunner.query(`
      CREATE TABLE "ledger" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "accountId" uuid NOT NULL,
        "transactionId" uuid NOT NULL,
        "amount" numeric(12,2) NOT NULL,
        "amountUsd" numeric(12,2) NOT NULL,
        "openingBalance" numeric(12,2) NOT NULL,
        "closingBalance" numeric(12,2) NOT NULL,
        "description" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ledger" PRIMARY KEY ("id")
      )
    `);

    // Add foreign keys
    await queryRunner.query(`
      ALTER TABLE "accounts"
      ADD CONSTRAINT "FK_accounts_userId"
      FOREIGN KEY ("userId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "ledger"
      ADD CONSTRAINT "FK_ledger_accountId"
      FOREIGN KEY ("accountId") REFERENCES "accounts"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "ledger"
      ADD CONSTRAINT "FK_ledger_transactionId"
      FOREIGN KEY ("transactionId") REFERENCES "transactions"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
    `);

    // Create indexes for better performance
    await queryRunner.query(`
      CREATE INDEX "IDX_accounts_userId" ON "accounts" ("userId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ledger_accountId" ON "ledger" ("accountId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_ledger_transactionId" ON "ledger" ("transactionId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_initiatorUserId" ON "transactions" ("initiatorUserId")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_transactions_type" ON "transactions" ("type")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_transactions_type"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_initiatorUserId"`);
    await queryRunner.query(`DROP INDEX "IDX_ledger_transactionId"`);
    await queryRunner.query(`DROP INDEX "IDX_ledger_accountId"`);
    await queryRunner.query(`DROP INDEX "IDX_accounts_userId"`);

    // Drop foreign keys
    await queryRunner.query(`ALTER TABLE "ledger" DROP CONSTRAINT "FK_ledger_transactionId"`);
    await queryRunner.query(`ALTER TABLE "ledger" DROP CONSTRAINT "FK_ledger_accountId"`);
    await queryRunner.query(`ALTER TABLE "accounts" DROP CONSTRAINT "FK_accounts_userId"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "ledger"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TYPE "transactions_status_enum"`);
    await queryRunner.query(`DROP TYPE "transactions_type_enum"`);
    await queryRunner.query(`DROP TABLE "accounts"`);
    await queryRunner.query(`DROP TYPE "accounts_currency_enum"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
