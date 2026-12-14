import 'reflect-metadata';
import { Container } from 'inversify';
import {Component} from './shared/types/component.enum.js';
import {RestApplication} from './rest/rest.application.js';
import {createOfferContainer} from './shared/types/offer/offer.container.js';
import {createRestApplicationContainer} from './rest/rest.container.js';
import {createUserContainer} from './shared/types/user/user.container.js';
import {createCommentContainer} from './shared/types/comment/comment.container.js';
import {createFavoriteContainer} from './shared/types/favorite/favorite.container.js';
import {createAuthContainer} from './shared/types/auth/auth.container.js';


async function bootstrap(): Promise<void> {
  const appContainer = Container.merge(
    createRestApplicationContainer(),
    createUserContainer(),
    createOfferContainer(),
    createCommentContainer(),
    createFavoriteContainer(),
    createAuthContainer()
  );

  const application = appContainer.get<RestApplication>(Component.RestApplication);
  await application.init();
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start the application', error);
  process.exitCode = 1;
});
