import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIsFormalToHelloMessages1796831887595 implements MigrationInterface {
  name = 'AddIsFormalToHelloMessages1796831887595';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "hello_message" ADD "isFormal" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "hello_message" DROP COLUMN "isFormal"`);
  }
}
