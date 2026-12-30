import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function databaseConfig(): TypeOrmModuleOptions {
  if (existsSync('../.env')) {
    loadEnvFile('../.env');
  }

  const requiredVariables = [
    'POSTGRES_HOST',
    'POSTGRES_PORT',
    'POSTGRES_USER',
    'POSTGRES_PASSWORD',
    'POSTGRES_DB',
  ];

  for (const variable of requiredVariables) {
    if (!process.env[variable]?.trim()) {
      throw new Error(`Missing enviroment variable: ${variable}`);
    }
  }

  const port = Number(process.env.POSTGRES_PORT);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('POSTGRES_PORT must be an integer between 1 and 65535');
  }

  return {
    type: 'postgres',
    host: process.env.POSTGRES_HOST,
    port: port,
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
    autoLoadEntities: true,
    synchronize: false,
    migrations: [join(__dirname, 'migrations/*.js')],
    migrationsTableName: 'migrations',
  };
}
