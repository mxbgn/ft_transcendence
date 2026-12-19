import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWallets1797519600000 implements MigrationInterface {
  name = 'CreateWallets1797519600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TABLE "wallets" (
        "wallet_id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" integer NOT NULL,
        "available_balance" integer NOT NULL DEFAULT 0,
        "locked_balance" integer NOT NULL DEFAULT 0,
        CONSTRAINT "wallet_available_nonnegative" CHECK ("available_balance" >= 0),
        CONSTRAINT "wallet_locked_nonnegative" CHECK ("locked_balance" >= 0),
        CONSTRAINT "REL_92558c08091598f7a4439586cd" UNIQUE ("user_id"),
        CONSTRAINT "PK_c1cf06e248522005c350032ee3b" PRIMARY KEY ("wallet_id"),
        CONSTRAINT "FK_92558c08091598f7a4439586cda" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "wallets"`);
    // Keep uuid-ossp: other tables may also depend on this extension.
  }
}
