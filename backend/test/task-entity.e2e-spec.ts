import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, QueryRunner, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { TaskEntity } from '../src/tasks/task.entity';
import { TaskStatus } from '../src/tasks/task-status.enum';
import { User } from '../src/users/user.entity';

describe('TaskEntity (e2e)', () => {
  let moduleFixture: TestingModule;
  let queryRunner: QueryRunner;
  let repository: Repository<TaskEntity>;
  let creatorId: number;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
  });

  beforeEach(async () => {
    const dataSource = moduleFixture.get(DataSource);

    queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    repository = queryRunner.manager.getRepository(TaskEntity);
    const userRepository = queryRunner.manager.getRepository(User);

    const creator = await userRepository.save(
      userRepository.create({
        email: 'task-creator@example.com',
        passwordHash: 'test-password-hash',
        displayName: 'Task Creator',
      }),
    );
    creatorId = creator.id;
  });

  afterEach(async () => {
    try {
      if (queryRunner?.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
    } finally {
      await queryRunner?.release();
    }
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('should create a task with default values', async () => {
    const task = repository.create({
      title: 'Build a website',
      description: 'Create a portfolio website',
      category: 'Programming',
      bounty: 100,
      isRemote: true,
      creatorId,
    });

    const savedTask = await repository.save(task);

    expect(savedTask.id).toBeGreaterThan(0);
    expect(savedTask.status).toBe(TaskStatus.OPEN);
    expect(savedTask.locationText).toBeNull();
    expect(savedTask.createdAt).toBeInstanceOf(Date);
    expect(savedTask.updatedAt).toBeInstanceOf(Date);
  });

  it('should reject a task with a negative bounty', async () => {
    const task = repository.create({
      title: 'Build a website',
      description: 'Create a portfolio website',
      category: 'Programming',
      bounty: -100,
      isRemote: true,
      creatorId,
    });

    await expect(repository.save(task)).rejects.toThrow('CHK_task_bounty_positive');
  });

  it('should reject a task with a nonexistent creator', async () => {
    const task = repository.create({
      title: 'Build a website',
      description: 'Create a portfolio website',
      category: 'Programming',
      bounty: 100,
      isRemote: true,
      creatorId: -1,
    });

    await expect(repository.save(task)).rejects.toThrow('FK_f4cb489461bc751498a28852356');
  });

  it('should prevent deleting a user who has created a task', async () => {
    const task = repository.create({
      title: 'Build a website',
      description: 'Create a portfolio website',
      category: 'Programming',
      bounty: 100,
      isRemote: true,
      creatorId,
    });

    await repository.save(task);

    const userRepository = queryRunner.manager.getRepository(User);

    await expect(userRepository.delete(creatorId)).rejects.toThrow(
      'FK_f4cb489461bc751498a28852356',
    );
  });

  it('should update updatedAt without changing createdAt', async () => {
    const task = repository.create({
      title: 'Build a website',
      description: 'Create a portfolio website',
      category: 'Programming',
      bounty: 100,
      isRemote: true,
      creatorId,
      updatedAt: new Date('2020-01-01T00:00:00Z'),
    });

    const savedTask = await repository.save(task);

    await repository.update(savedTask.id, {
      title: 'Build a professional website',
    });

    const updatedTask = await repository.findOneByOrFail({
      id: savedTask.id,
    });

    expect(updatedTask.title).toBe('Build a professional website');
    expect(updatedTask.createdAt.getTime()).toBe(savedTask.createdAt.getTime());
    expect(updatedTask.updatedAt.getTime()).toBeGreaterThan(savedTask.updatedAt.getTime());
  });
});
