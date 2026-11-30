import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { writeFileSync } from 'node:fs';
import { AppModule } from './app.module';
import { swaggerConfig } from './swagger.config';

async function generateOpenApi() {
  const app = await NestFactory.create(AppModule);

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  writeFileSync('openapi.json', JSON.stringify(document, null, 2) + '\n');

  await app.close();
}

void generateOpenApi();
