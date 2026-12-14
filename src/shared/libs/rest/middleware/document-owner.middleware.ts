import {DocumentOwner} from '../../../types/document-owner.interface.js';
import {Middleware} from './middleware.interface.js';
import {NextFunction, Request, Response} from 'express';
import {HttpError} from '../error/http-error.js';
import {StatusCodes} from 'http-status-codes';

export class DocumentOwnerMiddleware implements Middleware {
  constructor(
    private readonly service: DocumentOwner,
    private readonly entityName: string,
    private readonly paramName: string,
  ) {}

  public async execute(
    { params, tokenPayload }: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> {
    if (!tokenPayload) {
      throw new HttpError(
        StatusCodes.UNAUTHORIZED,
        'Unauthorized',
        'DocumentOwnerMiddleware',
      );
    }

    const documentId = params[this.paramName];

    if (typeof documentId !== 'string') {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        `Invalid parameter ${this.paramName}`,
        'DocumentOwnerMiddleware',
      );
    }

    const isOwner = await this.service.isOwner(documentId, tokenPayload.id);

    if (!isOwner) {
      throw new HttpError(
        StatusCodes.FORBIDDEN,
        `You are not the owner of ${this.entityName} ${documentId}.`,
        'DocumentOwnerMiddleware',
      );
    }

    next();
  }
}
