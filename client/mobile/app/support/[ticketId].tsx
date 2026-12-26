import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { useSupportTicket } from '../../src/features/support/support.hooks';

export default function SupportTicketDetailScreen() {
  const router = useRouter();
  const { t } = useAppLanguage();
  const params = useLocalSearchParams<{ ticketId: string }>();
  const ticketId = Array.isArray(params.ticketId) ? params.ticketId[0] : params.ticketId;

  const { ticket, loading, sending, error, loadTicket, sendMessage } = useSupportTicket(
    ticketId || '',
  );

  const [message, setMessage] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (ticketId) {
        loadTicket();
      }
    }, [ticketId, loadTicket]),
  );

  const isClosed = ticket?.status === 'RESOLVED' || ticket?.status === 'CLOSED';

  const handleSend = async () => {
    const cleanMessage = message.trim();

    if (!cleanMessage || sending) {
      return;
    }

    const success = await sendMessage(cleanMessage);

    if (success) {
      setMessage('');
    }
  };

  if (loading && !ticket) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#174B3A" />
        <Text style={styles.loadingText}>{t('support.loading')}</Text>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>{t('support.ticketUnavailable')}</Text>
        <Text style={styles.errorDescription}>{error || t('support.ticketLoadError')}</Text>
        <Pressable style={styles.primaryButton} onPress={() => loadTicket()}>
          <Text style={styles.primaryButtonText}>{t('support.tryAgain')}</Text>
        </Pressable>
        <Pressable style={styles.backLink} onPress={() => router.back()}>
          <Text style={styles.backLinkText}>{t('support.backToTickets')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel={t('support.goBack')}
        >
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{t('support.conversation')}</Text>
          <Text style={styles.headerSubtitle}>
            {t('support.ticketReference')}: {ticket.id.slice(0, 8)}
          </Text>
        </View>
      </View>

      <View style={styles.ticketSummary}>
        <Text style={styles.ticketSubject}>{ticket.subject}</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.category}>{ticket.category}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.status}>
              {t(`support.statuses.${ticket.status}`)}
            </Text>
          </View>
        </View>
        <View style={styles.priorityRow}>
          <Text style={styles.priorityLabel}>{t('support.priority')}</Text>
          <Text style={styles.priorityValue}>
            {t(`support.priorities.${ticket.priority}`)}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.messagesArea}
        contentContainerStyle={styles.messagesContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadTicket} tintColor="#174B3A" />
        }
      >
        <View style={styles.dateNotice}>
          <Text style={styles.dateNoticeText}>{t('support.conversationNotice')}</Text>
        </View>

        {ticket.messages.map((item) => {
          const isCustomer = item.senderUserId === ticket.customerId;

          return (
            <View
              key={item.id}
              style={[styles.messageRow, isCustomer ? styles.customerRow : styles.staffRow]}
            >
              <View
                style={[
                  styles.messageBubble,
                  isCustomer ? styles.customerBubble : styles.staffBubble,
                ]}
              >
                <Text
                  style={[
                    styles.senderLabel,
                    isCustomer ? styles.customerSender : styles.staffSender,
                  ]}
                >
                  {isCustomer ? t('support.you') : t('support.supportTeam')}
                </Text>

                <Text style={[styles.messageText, isCustomer && styles.customerMessageText]}>
                  {item.body}
                </Text>

                <Text style={[styles.messageTime, isCustomer && styles.customerMessageTime]}>
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
            </View>
          );
        })}

        {ticket.messages.length === 0 && (
          <Text style={styles.noMessages}>{t('support.noMessages')}</Text>
        )}

        {!!error && <Text style={styles.errorMessage}>{error}</Text>}
      </ScrollView>

      {isClosed ? (
        <View style={styles.closedNotice}>
          <Text style={styles.closedTitle}>{t('support.ticketClosed')}</Text>
          <Text style={styles.closedDescription}>{t('support.ticketClosedDescription')}</Text>
          <Pressable style={styles.primaryButton} onPress={() => router.replace('/support' as any)}>
            <Text style={styles.primaryButtonText}>{t('support.createAnotherTicket')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.composer}>
          <TextInput
            style={styles.messageInput}
            value={message}
            onChangeText={setMessage}
            placeholder={t('support.replyPlaceholder')}
            placeholderTextColor="#98A39C"
            multiline
            maxLength={10000}
            editable={!sending}
          />
          <Text style={styles.characterCount}>{message.length}/10000</Text>
          <Pressable
            style={[styles.sendButton, (!message.trim() || sending) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!message.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.sendButtonText}>{t('support.send')}</Text>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F5',
  },
  center: {
    flex: 1,
    backgroundColor: '#F5F7F5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  loadingText: {
    color: '#758078',
    marginTop: 12,
    fontSize: 13,
  },
  errorTitle: {
    color: '#1D2924',
    fontSize: 18,
    fontWeight: '700',
  },
  errorDescription: {
    color: '#758078',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5EAE6',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  backIcon: {
    color: '#174B3A',
    fontSize: 30,
    lineHeight: 34,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1D2924',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#758078',
    marginTop: 3,
  },
  ticketSummary: {
    padding: 21,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5EAE6',
  },
  ticketSubject: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1D2924',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  category: {
    fontSize: 12,
    color: '#758078',
  },
  statusBadge: {
    backgroundColor: '#E8F1EB',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  status: {
    fontSize: 10,
    color: '#174B3A',
    fontWeight: '700',
  },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  priorityLabel: {
    fontSize: 11,
    color: '#89938D',
  },
  priorityValue: {
    fontSize: 11,
    color: '#A66B16',
    fontWeight: '700',
  },
  messagesArea: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 40,
  },
  dateNotice: {
    alignSelf: 'center',
    backgroundColor: '#EAEFEB',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E1E8E2',
  },
  dateNoticeText: {
    color: '#758078',
    fontSize: 10,
  },
  messageRow: {
    width: '100%',
    marginBottom: 16,
  },
  customerRow: {
    alignItems: 'flex-end',
  },
  staffRow: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '88%',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowColor: '#172B20',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 5,
    elevation: 1,
  },
  customerBubble: {
    backgroundColor: '#174B3A',
    borderBottomRightRadius: 4,
  },
  staffBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAE6',
    borderBottomLeftRadius: 4,
  },
  senderLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 7,
  },
  customerSender: {
    color: '#D6E9DC',
  },
  staffSender: {
    color: '#174B3A',
  },
  messageText: {
    color: '#26352D',
    fontSize: 13,
    lineHeight: 21,
  },
  customerMessageText: {
    color: '#FFFFFF',
  },
  messageTime: {
    fontSize: 10,
    color: '#89938D',
    marginTop: 8,
    textAlign: 'right',
  },
  customerMessageTime: {
    color: '#D6E9DC',
  },
  noMessages: {
    color: '#758078',
    textAlign: 'center',
    marginTop: 25,
  },
  characterCount: {
    color: '#89938D',
    fontSize: 10,
    textAlign: 'right',
    marginTop: 5,
  },
  errorMessage: {
    color: '#B42318',
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 10,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5EAE6',
    gap: 9,
  },
  messageInput: {
    flex: 1,
    minHeight: 48,
    maxHeight: 110,
    borderWidth: 1,
    borderColor: '#DCE4DE',
    borderRadius: 17,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: '#1D2924',
    fontSize: 13,
  },
  sendButton: {
    backgroundColor: '#174B3A',
    minWidth: 82,
    height: 48,
    paddingHorizontal: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  closedNotice: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5EAE6',
    padding: 18,
  },
  closedTitle: {
    color: '#1D2924',
    fontSize: 15,
    fontWeight: '700',
  },
  closedDescription: {
    color: '#758078',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#174B3A',
    borderRadius: 11,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  backLink: {
    padding: 12,
  },
  backLinkText: {
    color: '#174B3A',
    fontWeight: '600',
  },
});
