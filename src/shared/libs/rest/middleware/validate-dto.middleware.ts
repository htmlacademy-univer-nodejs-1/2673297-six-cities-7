import { NextFunction, Request, Response } from 'express';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { ValidationError, validate } from 'class-validator';
import { StatusCodes } from 'http-status-codes';
import { Middleware } from './middleware.interface.js';

type ValidationErrorDetail = {
  field: string;
  message: string;
};

export class ValidateDtoMiddleware implements Middleware {
  constructor(private dto: ClassConstructor<object>) {
  }

  public async execute({body}: Request, res: Response, next: NextFunction): Promise<void> {
    const dtoInstance = plainToInstance(this.dto, body ?? {});
    const errors = await validate(dtoInstance);

    if (errors.length > 0) {
      res
        .status(StatusCodes.BAD_REQUEST)
        .json({
          statusCode: StatusCodes.BAD_REQUEST,
          message: 'Validation failed',
          details: errors.map((error: ValidationError): ValidationErrorDetail => ({
            field: error.property,
            message: Object.values(error.constraints ?? {}).join(', '),
          })),
        });
      return;
    }

    next();
  }
}
