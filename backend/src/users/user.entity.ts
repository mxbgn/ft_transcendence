import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('users')						//@Entity()	Defines the database table
export class User {
	@PrimaryGeneratedColumn()			//Generates a unique ID by postgreSQL
	id: string;

	@Column({unique: true})				//Defines a database column
	email: string;

	@Column()
	passwordHash: string;

	@Column()
	firstName: string;

	@Column()
	lastName: string;

	@Column({ nullable: true })
	displayName: string;

	@CreateDateColumn()					//Automatically stores creation time
	createdAt: Date;
}