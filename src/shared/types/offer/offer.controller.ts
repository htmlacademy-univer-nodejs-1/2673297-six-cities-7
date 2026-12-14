import { inject, injectable } from 'inversify';
import { Request, Response } from 'express';
import {BaseController} from '../../libs/rest/controller/base-controller.abstract.js';
import {Component} from '../component.enum.js';
import {Logger} from '../../libs/logger/logger.interface.js';
import {HttpMethod} from '../http-method.enum.js';
import {fillDTO} from '../../helpers/common.js';
import {OfferService} from './offer-service.interface.js';
import {OfferRdo} from './rdo/offer.rdo.js';
import {HttpError} from '../../libs/rest/error/http-error.js';
import {StatusCodes} from 'http-status-codes';
import {FullOfferRdo} from './rdo/full-offer.rdo.js';
import {CreateOfferDto} from './dto/create-offer.dto.js';
import {UpdateOfferDto} from './dto/update-offer.dto.js';
import {CityName} from '../city.enum.js';
import {ValidateObjectIdMiddleware} from '../../libs/rest/middleware/validate-objectid.middleware.js';
import {ValidateDtoMiddleware} from '../../libs/rest/middleware/validate-dto.middleware.js';
import {DocumentExistsMiddleware} from '../../libs/rest/middleware/document-exists.middleware.js';
import {PrivateRouteMiddleware} from '../../libs/rest/middleware/private-route.middleware.js';
import {DocumentOwnerMiddleware} from '../../libs/rest/middleware/document-owner.middleware.js';
import {FavoriteService} from '../favorite/favorite-service.interface.js';
import {DEFAULT_OFFER_COUNT, MAX_OFFER_COUNT} from './offer.constant.js';

@injectable()
export class OfferController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.OfferService) private readonly offerService: OfferService,
    @inject(Component.FavoriteService) private readonly favoriteService: FavoriteService
  ) {
    super(logger);
    this.logger.info('Register routes for OfferController');

    this.addRoute({
      path: '/',
      method: HttpMethod.Get,
      handler: this.index
    });

    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateDtoMiddleware(CreateOfferDto)
      ]
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Get,
      handler: this.get,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId')
      ]
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Patch,
      handler: this.update,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(UpdateOfferDto),
        new DocumentExistsMiddleware(this.offerService, 'Offer', 'offerId'),
        new DocumentOwnerMiddleware(this.offerService, 'Offer', 'offerId')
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
        new DocumentOwnerMiddleware(this.offerService, 'Offer', 'offerId')
      ]
    });

    this.addRoute({
      path: '/premium/:city',
      method: HttpMethod.Get,
      handler: this.premiumIndex
    });
  }

  public async index({ query, tokenPayload }: Request, res: Response): Promise<void> {
    const count = this.getRequestedCount(query.limit);
    const offers = await this.offerService.find(count);
    const favoriteIds = tokenPayload
      ? new Set(await this.favoriteService.findOfferIdsByUserId(tokenPayload.id))
      : new Set<string>();
    const responseData = offers.map((offer) => {
      const dto = fillDTO(OfferRdo, offer);
      dto.isFavorite = favoriteIds.has(offer.id);
      return dto;
    });

    this.sendSuccess(res, responseData);
  }

  public async create(
    { body, tokenPayload }: Request<Record<string, unknown>, Record<string, unknown>, CreateOfferDto>,
    res: Response
  ): Promise<void> {
    const result = await this.offerService.create({...body, user: tokenPayload.id});
    const responseData = fillDTO(FullOfferRdo, result);
    responseData.isFavorite = false;
    this.sendCreated(res, responseData);
  }

  public async get({ params, tokenPayload }: Request, res: Response): Promise<void> {
    const { offerId } = params;
    const offer = await this.offerService.findById(offerId.toString());
    const responseData = fillDTO(FullOfferRdo, offer);
    responseData.isFavorite = tokenPayload
      ? await this.favoriteService.exists(tokenPayload.id, offerId.toString())
      : false;
    this.sendSuccess(res, responseData);
  }

  public async update({ params, body, tokenPayload }: Request, res: Response): Promise<void> {
    const { offerId } = params;
    const result = await this.offerService.updateById(offerId.toString(), body as UpdateOfferDto);
    const responseData = fillDTO(FullOfferRdo, result);
    responseData.isFavorite = await this.favoriteService.exists(tokenPayload.id, offerId.toString());
    this.sendSuccess(res, responseData);
  }

  public async delete({ params }: Request, res: Response): Promise<void> {
    const { offerId } = params;
    await this.offerService.deleteById(offerId.toString());
    this.sendNoContent(res);
  }

  public async premiumIndex({ params, tokenPayload }: Request, res: Response): Promise<void> {
    const { city } = params;
    if (!Object.values(CityName).includes(city as CityName)) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Invalid city',
        'OfferController',
      );
    }

    const offers = await this.offerService.findPremiumByCity(city as CityName);
    const favoriteIds = tokenPayload
      ? new Set(await this.favoriteService.findOfferIdsByUserId(tokenPayload.id))
      : new Set<string>();
    const responseData = offers.map((offer) => {
      const dto = fillDTO(OfferRdo, offer);
      dto.isFavorite = favoriteIds.has(offer.id);
      return dto;
    });

    this.sendSuccess(res, responseData);
  }

  private getRequestedCount(limit: unknown): number {
    if (limit === undefined) {
      return DEFAULT_OFFER_COUNT;
    }

    const count = Number(limit);

    if (!Number.isInteger(count) || count < 1 || count > MAX_OFFER_COUNT) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        `Limit must be an integer from 1 to ${MAX_OFFER_COUNT}`,
        'OfferController'
      );
    }

    return count;
  }
}
