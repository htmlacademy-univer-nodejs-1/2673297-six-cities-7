import {inject, injectable} from 'inversify';
import {BaseController} from '../../libs/rest/controller/base-controller.abstract.js';
import {Component} from '../component.enum.js';
import {Logger} from '../../libs/logger/logger.interface.js';
import {HttpMethod} from '../http-method.enum.js';
import {PrivateRouteMiddleware} from '../../libs/rest/middleware/private-route.middleware.js';
import {FavoriteService} from './favorite-service.interface.js';
import {Request, Response} from 'express';
import {fillDTO} from '../../helpers/common.js';
import {OfferRdo} from '../offer/rdo/offer.rdo.js';
import {ValidateObjectIdMiddleware} from '../../libs/rest/middleware/validate-objectid.middleware.js';
import {DocumentExistsMiddleware} from '../../libs/rest/middleware/document-exists.middleware.js';
import {OfferService} from '../offer/offer-service.interface.js';

@injectable()
export class FavoriteController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.FavoriteService) private readonly favoriteService: FavoriteService,
    @inject(Component.OfferService) private readonly offerService: OfferService,
  ) {
    super(logger);

    this.logger.info('Register routes for FavoriteController');

    this.addRoute({
      path: '/',
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [
        new PrivateRouteMiddleware()
      ]
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
      ]
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Delete,
      handler: this.delete,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
      ]
    });
  }

  public async index({ tokenPayload }: Request, res: Response): Promise<void> {
    const favorites = await this.favoriteService.findByUserId(tokenPayload.id);
    const responseData = favorites.map((offer) => {
      const dto = fillDTO(OfferRdo, offer);
      dto.isFavorite = true;
      return dto;
    });
    this.sendSuccess(res, responseData);
  }

  public async create({ params, tokenPayload }: Request, res: Response): Promise<void> {
    const { offerId } = params;
    await this.favoriteService.add(tokenPayload.id, offerId.toString());
    const offer = await this.offerService.findById(offerId.toString());
    const responseData = fillDTO(OfferRdo, offer);
    responseData.isFavorite = true;
    this.sendCreated(res, responseData);
  }

  public async delete({ params, tokenPayload }: Request, res: Response): Promise<void> {
    const { offerId } = params;
    await this.favoriteService.remove(tokenPayload.id, offerId.toString());
    this.sendNoContent(res);
  }
}
