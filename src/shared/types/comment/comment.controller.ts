import {inject, injectable} from 'inversify';
import {BaseController} from '../../libs/rest/controller/base-controller.abstract.js';
import {Component} from '../component.enum.js';
import {Logger} from '../../libs/logger/logger.interface.js';
import {CommentService} from './comment-service.interface.js';
import {OfferService} from '../offer/offer-service.interface.js';
import {HttpMethod} from '../http-method.enum.js';
import {CreateCommentRequest} from './create-comment-request.type.js';
import {fillDTO} from '../../helpers/common.js';
import {CommentRdo} from './rdo/comment.rdo.js';
import {Request, Response} from 'express';
import {ValidateObjectIdMiddleware} from '../../libs/rest/middleware/validate-objectid.middleware.js';
import {ValidateDtoMiddleware} from '../../libs/rest/middleware/validate-dto.middleware.js';
import {CreateCommentDto} from './dto/create-comment.dto.js';
import {PrivateRouteMiddleware} from '../../libs/rest/middleware/private-route.middleware.js';
import {DocumentExistsMiddleware} from '../../libs/rest/middleware/document-exists.middleware.js';

@injectable()
export default class CommentController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.CommentService) private readonly commentService: CommentService,
    @inject(Component.OfferService) private readonly offerService: OfferService,
  ) {
    super(logger);

    this.logger.info('Register routes for CommentController');
    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateDtoMiddleware(CreateCommentDto),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId')
      ]
    });
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId')
      ]
    });
  }

  public async create(
    { body, tokenPayload }: CreateCommentRequest,
    res: Response
  ): Promise<void> {
    const comment = await this.commentService.create({...body, userId: tokenPayload.id});
    this.created(res, fillDTO(CommentRdo, comment));
  }

  public async index(_req: Request, res: Response): Promise<void> {
    const { offerId } = _req.params;
    const comments = await this.commentService.findByOfferId(offerId.toString());
    const responseData = fillDTO(CommentRdo, comments);
    this.ok(res, responseData);
  }
}
