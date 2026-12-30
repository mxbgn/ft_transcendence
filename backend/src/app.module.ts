import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HelloModule } from './hello/hello.module';
import { databaseConfig } from './database/database.config';
import { TasksModule } from './tasks/tasks.module';
import { UsersModule } from './users/users.module';
import { HealthModule } from './health/health.module';
import { WalletModule } from './wallet/wallet.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...databaseConfig(),
        migrationsRun: process.env.DB_MIGRATIONS_RUN !== 'false',
      }),
    }),
    HelloModule,
    TasksModule,
    UsersModule,
    HealthModule,
    WalletModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
