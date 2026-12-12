import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTasks1797001139518 implements MigrationInterface {
  name = 'CreateTasks1797001139518';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."tasks_status_enum" AS ENUM('OPEN', 'ASSIGNED', 'SUBMITTED', 'COMPLETED', 'CANCELLED', 'DISPUTED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" SERIAL NOT NULL, "title" character varying(100) NOT NULL, "description" text NOT NULL, "category" character varying(50) NOT NULL, "bounty" integer NOT NULL, "is_remote" boolean NOT NULL, "location_text" character varying(30), "status" "public"."tasks_status_enum" NOT NULL DEFAULT 'OPEN', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "creator_id" integer NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_task_bounty_positive" CHECK ("bounty" > 0), CONSTRAINT "PK_8d12ff38fcc62aaba2cab748772" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ec55d53ea3b5c47fb03326a826" ON "tasks"  ("category") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6086c8dafbae729a930c04d865" ON "tasks"  ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_cb3724030e9674f2c17b7573aa" ON "tasks"  ("created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f4cb489461bc751498a2885235" ON "tasks"  ("creator_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_f4cb489461bc751498a2885235"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_cb3724030e9674f2c17b7573aa"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_6086c8dafbae729a930c04d865"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ec55d53ea3b5c47fb03326a826"`);
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`DROP TYPE "public"."tasks_status_enum"`);
  }
}
