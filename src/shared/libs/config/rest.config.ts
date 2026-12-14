import { config } from 'dotenv';
import {Config} from './config.interface.js';
import {createRestSchema, RestSchema} from './rest.schema.js';
import {Logger} from '../logger/logger.interface.js';
import {inject, injectable} from 'inversify';
import {Component} from '../../types/component.enum.js';

const REQUIRED_ENVIRONMENT_VARIABLES = [
  'PORT',
  'SALT',
  'DB_HOST',
  'DB_USER',
  'DB_PASSWORD',
  'DB_PORT',
  'DB_NAME',
  'UPLOAD_DIRECTORY',
  'JWT_SECRET',
  'IMPORT_USER_PASSWORD',
] as const;

@injectable()
export class RestConfig implements Config<RestSchema> {
  private readonly config: RestSchema;

  constructor(
    @inject(Component.Logger) private readonly logger: Logger
  ) {
    config();

    for (const variableName of REQUIRED_ENVIRONMENT_VARIABLES) {
      if (!process.env[variableName]) {
        throw new Error(`Environment variable ${variableName} is not set`);
      }
    }

    const configRestSchema = createRestSchema();
    configRestSchema.load({});
    configRestSchema.validate({ allowed: 'strict' });

    this.config = configRestSchema.getProperties();
    this.logger.info('Configuration loaded and successfully validated');
  }

  public get<T extends keyof RestSchema>(key: T): RestSchema[T] {
    return this.config[key];
  }
}
