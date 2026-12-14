import {defaultClasses, getModelForClass, modelOptions, prop} from '@typegoose/typegoose';
import {User, UserType} from './user.type.js';
import {createSHA256} from '../../helpers/hash.js';

const DEFAULT_AVATAR_PATH = 'avatar.svg';

export interface UserEntity extends defaultClasses.Base {}

@modelOptions({
  schemaOptions: {
    collection: 'users'
  }
})

export class UserEntity extends defaultClasses.TimeStamps implements User {
  @prop({ required: true, minlength: 1, maxlength: 15 })
  public name: string;

  @prop({ unique: true, required: true })
  public email: string;

  @prop({ required: false, default: DEFAULT_AVATAR_PATH })
  public avatarPath?: string;

  @prop({
    type: () => String,
    enum: UserType,
    required: true,
    default: UserType.Default
  })
  public type: UserType;

  @prop({ required: true })
  private password?: string;

  constructor(userData: User) {
    super();

    this.email = userData.email;
    this.avatarPath = userData.avatarPath ?? DEFAULT_AVATAR_PATH;
    this.name = userData.name;
    this.type = userData.type;
  }

  public setPassword(password: string, salt: string) {
    this.password = createSHA256(password, salt);
  }

  public verifyPassword(password: string, salt: string) {
    const hashPassword = createSHA256(password, salt);
    return hashPassword === this.password;
  }
}

export const UserModel = getModelForClass(UserEntity);
