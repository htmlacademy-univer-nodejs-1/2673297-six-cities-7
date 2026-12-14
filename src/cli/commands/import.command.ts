import chalk from 'chalk';
import { Command } from './command.interface.js';
import { TSVFileReader } from '../../shared/libs/file-reader/tsv-file-reader.js';
import { Offer } from '../../shared/types/offer/offer.type.js';
import { UserService } from '../../shared/types/user/user-service.interface.js';
import { OfferService } from '../../shared/types/offer/offer-service.interface.js';
import { DatabaseClient } from '../../shared/libs/database-client/database-client.interface.js';
import { Logger } from '../../shared/libs/logger/logger.interface.js';
import { ConsoleLogger } from '../../shared/libs/logger/console-logger.js';
import { DefaultUserService } from '../../shared/types/user/default-user.service.js';
import { UserModel } from '../../shared/types/user/user.entity.js';
import { DefaultOfferService } from '../../shared/types/offer/default-offer.service.js';
import { OfferModel } from '../../shared/types/offer/offer.entity.js';
import { MongoDatabaseClient } from '../../shared/libs/database-client/mongo-database-client.js';
import { CreateOfferWithUserDto } from '../../shared/types/offer/dto/create-offer.dto.js';
import { getMongoURI } from '../../shared/helpers/database.js';
import { getErrorMessage } from '../../shared/helpers/common.js';
import { DefaultCommentService } from '../../shared/types/comment/default-comment.service.js';
import { CommentService } from '../../shared/types/comment/comment-service.interface.js';
import { CommentModel } from '../../shared/types/comment/comment.entity.js';
import { RestConfig } from '../../shared/libs/config/rest.config.js';

export class ImportCommand implements Command {
  private readonly userService: UserService;
  private readonly offerService: OfferService;
  private readonly commentService: CommentService;
  private readonly databaseClient: DatabaseClient;
  private readonly logger: Logger;
  private salt = '';
  private userPassword = '';

  constructor() {
    this.onImportedLine = this.onImportedLine.bind(this);
    this.onCompleteImport = this.onCompleteImport.bind(this);
    this.onImportError = this.onImportError.bind(this);

    this.logger = new ConsoleLogger();
    this.userService = new DefaultUserService(this.logger, UserModel);
    this.commentService = new DefaultCommentService(CommentModel, OfferModel);
    this.offerService = new DefaultOfferService(this.logger, OfferModel, this.commentService);
    this.databaseClient = new MongoDatabaseClient(this.logger);
  }

  public getName(): string {
    return '--import';
  }

  public async execute(filename: string): Promise<void> {
    if (!filename) {
      console.error(chalk.red('Error: not enough arguments. Usage: --import <path>'));
      return;
    }

    const config = new RestConfig(this.logger);
    const uri = getMongoURI(
      config.get('DB_USER'),
      config.get('DB_PASSWORD'),
      config.get('DB_HOST'),
      config.get('DB_PORT'),
      config.get('DB_NAME')
    );
    this.salt = config.get('SALT');
    this.userPassword = config.get('IMPORT_USER_PASSWORD');

    await this.databaseClient.connect(uri);

    const fileReader = new TSVFileReader(filename.trim());

    fileReader.on('line', this.onImportedLine);
    fileReader.on('end', this.onCompleteImport);
    fileReader.on('error', this.onImportError);

    try {
      await fileReader.read();
    } catch (error) {
      console.error(chalk.red(`Can't import data from file: ${filename}`));
      console.error(chalk.red(getErrorMessage(error)));
      await this.databaseClient.disconnect();
    }
  }

  private async onImportedLine(offer: Offer, resolve: () => void) {
    try {
      await this.saveOffer(offer);
    } catch (error) {
      this.logger.error(`Failed to save offer "${offer.name}"`, error as Error);
    } finally {
      resolve();
    }
  }

  private async onCompleteImport(count: number): Promise<void> {
    console.info(chalk.bold.green(`${count} rows imported.`));

    try {
      await this.databaseClient.disconnect();
    } catch (error) {
      this.logger.error('Failed to disconnect from the database', error as Error);
    }
  }

  private onImportError(message: string) {
    console.error(chalk.red(message));
  }

  private async saveOffer(offer: Offer) {
    const user = await this.userService.findOrCreate({
      name: offer.user.name,
      email: offer.user.email,
      avatarPath: offer.user.avatarPath,
      type: offer.user.type,
      password: this.userPassword,
    }, this.salt);

    const dto: CreateOfferWithUserDto = {
      name: offer.name,
      description: offer.description,
      createdDate: offer.createdDate,
      city: offer.city.name,
      preview: offer.preview,
      images: offer.images,
      isPremium: offer.isPremium,
      type: offer.type,
      numberRooms: offer.numberRooms,
      numberGuests: offer.numberGuests,
      cost: offer.cost,
      comforts: offer.comforts,
      user: user.id,
      coordinates: offer.coordinates,
    };

    await this.offerService.create(dto);
  }
}
