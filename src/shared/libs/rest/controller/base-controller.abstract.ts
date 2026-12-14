import { injectable } from 'inversify';
import { StatusCodes } from 'http-status-codes';
import { Response, Router } from 'express';
import asyncHandler from 'express-async-handler';
import { Controller } from './controller.interface.js';
import { Logger } from '../../logger/logger.interface.js';
import { Route } from '../../../types/route.interface.js';

const DEFAULT_CONTENT_TYPE = 'application/json';

@injectable()
export abstract class BaseController implements Controller {
  private readonly routerInstance: Router;

  constructor(
    protected readonly logger: Logger
  ) {
    this.routerInstance = Router();
  }

  get router() {
    return this.routerInstance;
  }

  public addRoute(route: Route): void {
    const wrapperAsyncHandler = asyncHandler(route.handler.bind(this));
    const middlewareHandlers = route.middlewares?.map(
      (item) => asyncHandler(item.execute.bind(item))
    );
    const allHandlers = middlewareHandlers ? [...middlewareHandlers, wrapperAsyncHandler] : wrapperAsyncHandler;
    this.routerInstance[route.method](route.path, allHandlers);
    this.logger.info(`Route registered: ${route.method.toUpperCase()} ${route.path}`);
  }

  public send<T>(res: Response, statusCode: number, data: T): void {
    res
      .type(DEFAULT_CONTENT_TYPE)
      .status(statusCode)
      .json(data);
  }

  public sendCreated<T>(res: Response, data: T): void {
    this.send(res, StatusCodes.CREATED, data);
  }

  public sendSuccess<T>(res: Response, data: T): void {
    this.send(res, StatusCodes.OK, data);
  }

  public sendNoContent(res: Response): void {
    res
      .status(StatusCodes.NO_CONTENT)
      .end();
  }
}
