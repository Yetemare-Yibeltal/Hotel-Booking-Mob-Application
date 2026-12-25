export type SupportTicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'WAITING_ON_CUSTOMER'
  | 'RESOLVED'
  | 'CLOSED';

export type SupportTicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type SupportTicketMessage = {
  id: string;
  ticketId: string;
  senderUserId: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
};

export type SupportTicket = {
  id: string;
  subject: string;
  description: string;
  category: string;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  customerId: string;
  hotelId: string | null;
  assignedToId: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  messages: SupportTicketMessage[];
};

export type CreateSupportTicketInput = {
  subject: string;
  description: string;
  category: string;
  hotelId?: string;
};

export type CreateSupportTicketMessageInput = {
  body: string;
};
