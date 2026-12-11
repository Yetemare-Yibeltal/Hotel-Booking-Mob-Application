import { Injectable } from '@nestjs/common';
import { AvailabilitySearchInput, AvailabilitySearchService } from './availability-search.service';

@Injectable()
export class AvailabilityService {
  constructor(private readonly availabilitySearchService: AvailabilitySearchService) {}

  /**
   * Searches available room types for a public hotel.
   *
   * The hotel is identified by its public slug.
   * Inventory and booking calculations are handled by
   * AvailabilitySearchService.
   */
  async searchHotelAvailability(hotelSlug: string, input: AvailabilitySearchInput) {
    return this.availabilitySearchService.search(hotelSlug, input);
  }
}
