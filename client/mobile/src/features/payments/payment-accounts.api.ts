import { apiRequest } from '../../services/apiClient';

export type HotelPaymentAccountType = 'BANK_TRANSFER' | 'TELEBIRR';

export interface HotelPaymentAccount {
  id: string;
  type: HotelPaymentAccountType;
  providerName: string;
  accountNumber: string | null;
  phoneNumber: string | null;
  accountHolderName: string;
  instructions: string | null;
  isActive: boolean;
  displayOrder: number;
}

export async function getHotelPaymentAccounts(hotelSlug: string): Promise<HotelPaymentAccount[]> {
  if (!hotelSlug.trim()) {
    throw new Error('Hotel information is missing.');
  }

  return apiRequest<HotelPaymentAccount[]>(
    `/hotels/${encodeURIComponent(hotelSlug)}/payment-accounts`,
  );
}
