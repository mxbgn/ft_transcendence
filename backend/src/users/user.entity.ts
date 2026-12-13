import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('users')            //@Entity()  Defines the database table
export class User {
  @PrimaryGeneratedColumn()      //Generates a unique ID by postgreSQL
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ type: 'varchar', nullable: true })
  firstName: string | null;

  @Column({ type: 'varchar', nullable: true })
  lastName: string | null;

  @Column()
  displayName: string;

  @CreateDateColumn({ type: Date })          //Automatically stores creation time
  createdAt: Date;

  @Column('int', { array: true, default: '{}' })
  offeredTaskIds: number[];

  @Column('int', { array: true, default: '{}' })
  acceptedTaskIds: number[];
}
