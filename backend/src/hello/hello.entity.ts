import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('hello_message')
export class HelloEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  message: string;

  @Column()
  language: string;

  @Column({ default: false })
  isFormal: boolean;
}
