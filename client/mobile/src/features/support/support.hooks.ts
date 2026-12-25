import { useCallback, useState } from 'react';
import {
  createSupportTicket,
  fetchMySupportTicket,
  fetchMySupportTickets,
  sendSupportTicketMessage,
} from './support.api';
import type {
  CreateSupportTicketInput,
  SupportTicket,
} from './support.types';

export function useMySupportTickets() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const result = await fetchMySupportTickets();
      setTickets(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load support tickets.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  return {
    tickets,
    loading,
    refreshing,
    error,
    loadTickets,
  };
}

export function useSupportTicket(ticketId: string) {
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await fetchMySupportTicket(ticketId);
      setTicket(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this ticket.');
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  const sendMessage = useCallback(async (body: string) => {
    const message = body.trim();

    if (!message || !ticket) {
      return false;
    }

    if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') {
      setError('This ticket is closed. Please create a new ticket.');
      return false;
    }

    setSending(true);
    setError(null);

    try {
      await sendSupportTicketMessage(ticketId, { body: message });
      const updatedTicket = await fetchMySupportTicket(ticketId);
      setTicket(updatedTicket);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message.');
      return false;
    } finally {
      setSending(false);
    }
  }, [ticket, ticketId]);

  return {
    ticket,
    loading,
    sending,
    error,
    loadTicket,
    sendMessage,
  };
}

export async function submitSupportTicket(
  input: CreateSupportTicketInput,
): Promise<SupportTicket> {
  return createSupportTicket(input);
}