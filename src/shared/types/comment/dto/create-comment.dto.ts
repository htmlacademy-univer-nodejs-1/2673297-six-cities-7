import {IsInt, IsMongoId, IsOptional, IsString, Length, Max, Min} from 'class-validator';
import {CreateCommentMessages} from './create-comment.messages.js';

export class CreateCommentDto {
  @IsString({ message: CreateCommentMessages.text.invalidFormat })
  @Length(5, 1024, { message: CreateCommentMessages.text.lengthField })
  public text: string;

  @IsInt({ message: CreateCommentMessages.rating.invalidFormat })
  @Min(1, { message: CreateCommentMessages.rating.minValue })
  @Max(5, { message: CreateCommentMessages.rating.maxValue })
  public rating: number;

  @IsOptional()
  @IsMongoId({ message: CreateCommentMessages.offerId.invalidFormat })
  public offerId?: string;

  @IsOptional()
  @IsMongoId({ message: CreateCommentMessages.userId.invalidFormat })
  public userId?: string;
}
