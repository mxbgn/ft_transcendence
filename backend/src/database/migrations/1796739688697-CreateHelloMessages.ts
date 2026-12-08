import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateHelloMessages1796739688697 implements MigrationInterface {
  name = 'CreateHelloMessages1796739688697';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "hello_message" ("id" SERIAL NOT NULL, "message" character varying NOT NULL, "language" character varying NOT NULL, CONSTRAINT "PK_8e7f74e09a2a0d84a1d8c852f54" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "hello_message"`);
  }
}
