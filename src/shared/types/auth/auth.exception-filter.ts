import {ExceptionFilter} from '../../libs/rest/exception-filter/exception-filter.interface.js';
import {Logger} from '../../libs/logger/logger.interface.js';
import {inject, injectable} from 'inversify';
import {Component} from '../component.enum.js';
import {BaseUserException} from './errors/base-user.exception.js';
import { NextFunction, Request, Response } from 'express';

@injectable()
export class AuthExceptionFilter implements ExceptionFilter {
  constructor(
    @inject(Component.Logger) private readonly logger: Logger
  ) {
    this.logger.info('Register AuthExceptionFilter');
  }

  public catch(error: unknown, _req: Request, res: Response, next: NextFunction): void {
    if (! (error instanceof BaseUserException)) {
      return next(error);
    }

    this.logger.error(`[AuthModule] ${error.message}`, error);
    res.status(error.httpStatusCode)
      .json({
        type: 'AUTHORIZATION',
        error: error.message,
      });
  }
}
