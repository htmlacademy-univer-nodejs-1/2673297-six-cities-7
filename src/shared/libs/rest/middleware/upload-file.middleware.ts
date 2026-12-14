import { NextFunction, Request, Response } from 'express';
import * as crypto from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { Middleware } from './middleware.interface.js';
import multer, {diskStorage} from 'multer';
import {extension} from 'mime-types';
import {HttpError} from '../error/http-error.js';
import {StatusCodes} from 'http-status-codes';

const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export class UploadFileMiddleware implements Middleware {
  constructor(
    private readonly uploadDirectory: string,
    private readonly fieldName: string,
  ) {
    mkdirSync(this.uploadDirectory, { recursive: true });
  }

  public async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    const storage = diskStorage({
      destination: this.uploadDirectory,
      filename: (_req, file, callback) => {
        const fileExtension = extension(file.mimetype) || 'bin';
        const filename = crypto.randomUUID();
        callback(null, `${filename}.${fileExtension}`);
      }
    });

    const uploadSingleFileMiddleware = multer({
      storage,
      limits: { fileSize: MAX_AVATAR_SIZE },
      fileFilter: (_req, file, callback) => {
        const fileExtension = extension(file.mimetype);

        if (fileExtension && ALLOWED_IMAGE_EXTENSIONS.includes(fileExtension)) {
          callback(null, true);
          return;
        }

        callback(new HttpError(
          StatusCodes.BAD_REQUEST,
          'Only .jpg and .png images are allowed',
          'UploadFileMiddleware'
        ));
      }
    }).single(this.fieldName);

    uploadSingleFileMiddleware(req, res, next);
  }
}
