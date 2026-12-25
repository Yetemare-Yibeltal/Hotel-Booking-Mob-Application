import { apiRequest } from '../../services/apiClient';
import type {
  CreateSupportTicketInput,
  CreateSupportTicketMessageInput,
  SupportTicket,
  SupportTicketMessage,
} from './support.types';

export async function fetchMySupportTickets(): Promise<SupportTicket[]> {
  return apiRequest<SupportTicket[]>('/support/tickets/me', {}, true);
}

export async function fetchMySupportTicket(ticketId: string): Promise<SupportTicket> {
  return apiRequest<SupportTicket>(`/support/tickets/${encodeURIComponent(ticketId)}`, {}, true);
}

export async function createSupportTicket(input: CreateSupportTicketInput): Promise<SupportTicket> {
  return apiRequest<SupportTicket>(
    '/support/tickets',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true,
  );
}

export async function sendSupportTicketMessage(
  ticketId: string,
  input: CreateSupportTicketMessageInput,
): Promise<SupportTicketMessage> {
  return apiRequest<SupportTicketMessage>(
    `/support/tickets/${encodeURIComponent(ticketId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true,
  );
}
