import { DataSource, DataSourceOptions } from 'typeorm';
import { join } from 'node:path';
import { databaseConfig } from './database.config';

export default new DataSource({
  ...(databaseConfig() as DataSourceOptions),
  entities: [join(__dirname, '../**/*.entity.js')],
});
