import { CreateCommentDto } from './dto/create-comment.dto.js';
import { DocumentType } from '@typegoose/typegoose';
import { CommentEntity } from './comment.entity.js';

export type CreateCommentWithRelationsDto = CreateCommentDto & {
  offerId: string;
  userId: string;
};

export interface CommentService {
  create(dto: CreateCommentWithRelationsDto): Promise<DocumentType<CommentEntity>>;
  findByOfferId(offerId: string): Promise<DocumentType<CommentEntity>[]>;
  deleteByOfferId(offerId: string): Promise<number>;
  recalculateOfferRating(offerId: string): Promise<void>;
}
