import { TaskStatus } from './task-status.enum';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  Check,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('tasks')
@Check('CHK_task_bounty_positive', '"bounty" > 0')
export class TaskEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('varchar', { length: 100 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Index()
  @Column('varchar', { length: 50 })
  category: string;

  @Column({ type: 'int' })
  bounty: number;

  @Column({ name: 'is_remote', type: 'boolean' })
  isRemote: boolean;

  @Column({ name: 'location_text', type: 'varchar', length: 30, nullable: true })
  locationText: string | null;

  @Index()
  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.OPEN,
  })
  status: TaskStatus;

  @Index()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Index()
  @Column({ name: 'creator_id', type: 'int' })
  creatorId: number;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
