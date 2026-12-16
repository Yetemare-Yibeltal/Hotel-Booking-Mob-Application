export interface SeasonalRatePrice {
  name: string;
  startDate: Date;
  endDate: Date;
  pricePerNightMinor: number;
}

export interface StayPricing {
  totalAmountMinor: number;
  averageNightlyRateMinor: number;
  nightlyPrices: Array<{
    date: string;
    pricePerNightMinor: number;
    isSeasonal: boolean;
    seasonalRateName: string | null;
  }>;
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function calculateStayPricing(
  checkInDate: Date,
  checkOutDate: Date,
  basePriceMinor: number,
  numberOfRooms: number,
  seasonalRates: SeasonalRatePrice[],
): StayPricing {
  if (!Number.isSafeInteger(basePriceMinor) || basePriceMinor < 0) {
    throw new Error('The base room price is invalid.');
  }

  if (!Number.isSafeInteger(numberOfRooms) || numberOfRooms < 1) {
    throw new Error('The number of rooms is invalid.');
  }

  const numberOfNights =
    (checkOutDate.getTime() - checkInDate.getTime()) / MILLISECONDS_PER_DAY;

  if (!Number.isSafeInteger(numberOfNights) || numberOfNights < 1) {
    throw new Error('The stay date range is invalid.');
  }

  let perRoomTotalMinor = 0;
  const nightlyPrices: StayPricing['nightlyPrices'] = [];

  for (let night = 0; night < numberOfNights; night++) {
    const date = new Date(checkInDate.getTime() + night * MILLISECONDS_PER_DAY);

    const seasonalRate = seasonalRates.find(
      (rate) =>
        rate.startDate.getTime() <= date.getTime() &&
        rate.endDate.getTime() >= date.getTime(),
    );

    const pricePerNightMinor =
      seasonalRate?.pricePerNightMinor ?? basePriceMinor;

    if (!Number.isSafeInteger(pricePerNightMinor) || pricePerNightMinor < 0) {
      throw new Error('A nightly room price is invalid.');
    }

    perRoomTotalMinor += pricePerNightMinor;

    if (!Number.isSafeInteger(perRoomTotalMinor)) {
      throw new Error('The calculated booking amount is too large.');
    }

    nightlyPrices.push({
      date: date.toISOString().slice(0, 10),
      pricePerNightMinor,
      isSeasonal: Boolean(seasonalRate),
      seasonalRateName: seasonalRate?.name ?? null,
    });
  }

  const totalAmountMinor = perRoomTotalMinor * numberOfRooms;

  if (!Number.isSafeInteger(totalAmountMinor)) {
    throw new Error('The calculated booking amount is too large.');
  }

  return {
    totalAmountMinor,
    averageNightlyRateMinor: Math.round(perRoomTotalMinor / numberOfNights),
    nightlyPrices,
  };
}
