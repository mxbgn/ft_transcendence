import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';

export function databaseConfig(): TypeOrmModuleOptions {
  if (existsSync('../.env')) {
    loadEnvFile('../.env');
  }

  if (process.env.DB_NAME !== 'transcendence_demo') {
    throw new Error('Demo branch must use transcendence_demo database');
  }

  const requiredVariables = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];

  for (const variable of requiredVariables) {
    if (!process.env[variable]?.trim()) {
      throw new Error(`Missing enviroment variable: ${variable}`);
    }
  }

  const port = Number(process.env.DB_PORT);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535');
  }

  return {
    type: 'postgres',
    host: process.env.DB_HOST,
    port: port,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    autoLoadEntities: true,
    synchronize: false,
  };
}
