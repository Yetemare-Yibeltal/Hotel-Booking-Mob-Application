import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { ReviewsService } from './reviews.service';

interface CreateReviewBody {
  bookingId: string;
  rating: number;
  title?: string;
  comment: string;
}

interface RespondToReviewBody {
  response: string;
}

interface UpdateReviewVisibilityBody {
  isVisible: boolean;
}

@ApiTags('Reviews')
@Controller('hotels/:hotelId/reviews')
export class PublicHotelReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @ApiOperation({
    summary: 'List public reviews for a hotel',
  })
  findPublicReviews(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.reviewsService.findPublicForHotel(hotelId);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get a hotel review rating summary',
  })
  getReviewSummary(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.reviewsService.getPublicSummary(hotelId);
  }
}

@ApiTags('Reviews')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post('reviews')
  @ApiOperation({
    summary: 'Create a review for a completed booking',
  })
  createReview(@CurrentUser() user: AuthUser, @Body() dto: CreateReviewBody) {
    return this.reviewsService.createForCustomer(
      user.id,
      dto.bookingId,
      dto.rating,
      dto.comment,
      dto.title,
    );
  }

  @Get('reviews/me')
  @ApiOperation({
    summary: 'List reviews submitted by the authenticated customer',
  })
  findMyReviews(@CurrentUser() user: AuthUser) {
    return this.reviewsService.findForCustomer(user.id);
  }

  @Get('hotels/:hotelId/staff/reviews')
  @ApiOperation({
    summary: 'List reviews for a hotel for authorized staff',
  })
  findHotelReviews(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.reviewsService.findForHotelStaff(user.id, hotelId);
  }

  @Patch('hotels/:hotelId/staff/reviews/:reviewId/respond')
  @ApiOperation({
    summary: 'Respond to a customer review',
  })
  respondToReview(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: RespondToReviewBody,
  ) {
    return this.reviewsService.respondForHotel(user.id, hotelId, reviewId, dto.response);
  }

  @Patch('hotels/:hotelId/staff/reviews/:reviewId/visibility')
  @ApiOperation({
    summary: 'Change the public visibility of a hotel review',
  })
  updateReviewVisibility(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: UpdateReviewVisibilityBody,
  ) {
    return this.reviewsService.setVisibilityForHotel(user.id, hotelId, reviewId, dto.isVisible);
  }
}
