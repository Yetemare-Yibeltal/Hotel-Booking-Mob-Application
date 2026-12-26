import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { submitSupportTicket, useMySupportTickets } from '../../src/features/support/support.hooks';
import type { SupportTicketStatus } from '../../src/features/support/support.types';

const CATEGORIES = [
  'Booking issues',
  'Payment issues',
  'Hotel management',
  'Account access',
  'Other',
];

function statusLabel(status: SupportTicketStatus) {
  return status.replace(/_/g, ' ');
}

function statusColor(status: SupportTicketStatus) {
  switch (status) {
    case 'RESOLVED':
    case 'CLOSED':
      return '#237A50';
    case 'IN_PROGRESS':
      return '#2563A6';
    case 'WAITING_ON_CUSTOMER':
      return '#A66B16';
    default:
      return '#64748B';
  }
}

export default function SupportTicketsScreen() {
  const router = useRouter();
  const { t } = useAppLanguage();
  const { tickets, loading, refreshing, error, loadTickets } = useMySupportTickets();

  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const activeTicketCount = tickets.filter((ticket) =>
    ['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER'].includes(ticket.status),
  ).length;

  const resolvedTicketCount = tickets.filter((ticket) =>
    ['RESOLVED', 'CLOSED'].includes(ticket.status),
  ).length;

  useFocusEffect(
    useCallback(() => {
      loadTickets();
    }, [loadTickets]),
  );

  const createTicket = async () => {
    const cleanSubject = subject.trim();
    const cleanDescription = description.trim();

    if (cleanSubject.length < 5) {
      setFormError(t('support.subjectValidation'));
      return;
    }

    if (cleanDescription.length < 10) {
      setFormError(t('support.descriptionValidation'));
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const ticket = await submitSupportTicket({
        subject: cleanSubject,
        description: cleanDescription,
        category,
      });

      setSubject('');
      setDescription('');
      setCategory(CATEGORIES[0]);
      setShowForm(false);

      await loadTickets();
      router.push(`/support/${ticket.id}` as any);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('support.createError'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderTicket = (ticket: (typeof tickets)[number]) => (
    <Pressable
      key={ticket.id}
      style={({ pressed }) => [styles.ticketCard, pressed && styles.pressed]}
      onPress={() => router.push(`/support/${ticket.id}` as any)}
    >
      <View style={styles.ticketTopRow}>
        <Text style={styles.category}>{ticket.category}</Text>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor(ticket.status)}15` }]}>
          <Text style={[styles.statusText, { color: statusColor(ticket.status) }]}>
            {t(`support.statuses.${ticket.status}`)}
          </Text>
        </View>
      </View>

      <View style={styles.ticketMeta}>
        <Text style={styles.category}>{ticket.category}</Text>
        <Text style={styles.priorityText}>
          {t('support.priority')}: {t(`support.priorities.${ticket.priority}`)}
        </Text>
      </View>

      <Text style={styles.ticketSubject}>{ticket.subject}</Text>
      <Text style={styles.ticketDescription} numberOfLines={2}>
        {ticket.description}
      </Text>

      <View style={styles.ticketFooter}>
        <Text style={styles.ticketDate}>{new Date(ticket.updatedAt).toLocaleDateString()}</Text>
        <Text style={styles.viewDetails}>
          {t('support.viewDetails')} {'›'}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel={t('support.goBack')}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.title}>{t('support.title')}</Text>
          <Text style={styles.subtitle}>{t('support.subtitle')}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadTickets(true)}
            tintColor="#174B3A"
          />
        }
      >
        <View style={styles.introCard}>
          <Text style={styles.introTitle}>{t('support.helpTitle')}</Text>
          <Text style={styles.introDescription}>{t('support.helpDescription')}</Text>

          <Pressable
            style={styles.newTicketButton}
            onPress={() => {
              setFormError('');
              setShowForm((current) => !current);
            }}
          >
            <Text style={styles.newTicketButtonText}>
              {showForm ? t('support.cancel') : `+ ${t('support.newTicket')}`}
            </Text>
          </Pressable>
        </View>

        {showForm && (
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>{t('support.createTitle')}</Text>

            <Text style={styles.fieldLabel}>{t('support.subject')}</Text>
            <TextInput
              style={styles.input}
              value={subject}
              onChangeText={setSubject}
              placeholder={t('support.subjectPlaceholder')}
              placeholderTextColor="#98A39C"
              maxLength={180}
            />

            <Text style={styles.fieldLabel}>{t('support.category')}</Text>
            <View style={styles.categoryList}>
              {CATEGORIES.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[styles.categoryOption, category === item && styles.categoryOptionActive]}
                >
                  <Text
                    style={[
                      styles.categoryOptionText,
                      category === item && styles.categoryOptionTextActive,
                    ]}
                  >
                    {t(`support.categories.${item}`)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>{t('support.description')}</Text>
            <TextInput
              style={[styles.input, styles.descriptionInput]}
              value={description}
              onChangeText={setDescription}
              placeholder={t('support.descriptionPlaceholder')}
              placeholderTextColor="#98A39C"
              multiline
              textAlignVertical="top"
              maxLength={10000}
            />

            {!!formError && <Text style={styles.errorText}>{formError}</Text>}

            <Pressable
              style={[styles.submitButton, submitting && styles.disabledButton]}
              disabled={submitting}
              onPress={createTicket}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>{t('support.submitTicket')}</Text>
              )}
            </Pressable>
          </View>
        )}

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{tickets.length}</Text>
            <Text style={styles.summaryLabel}>{t('support.summary.total')}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{activeTicketCount}</Text>
            <Text style={styles.summaryLabel}>{t('support.summary.active')}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{resolvedTicketCount}</Text>
            <Text style={styles.summaryLabel}>{t('support.summary.resolved')}</Text>
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>{t('support.myTickets')}</Text>
          <Text style={styles.ticketCount}>{tickets.length}</Text>
        </View>

        {loading && tickets.length === 0 ? (
          <ActivityIndicator size="large" color="#174B3A" style={styles.loader} />
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadTickets()}>
              <Text style={styles.retryText}>{t('support.tryAgain')}</Text>
            </Pressable>
          </View>
        ) : tickets.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{t('support.emptyTitle')}</Text>
            <Text style={styles.emptyDescription}>{t('support.emptyDescription')}</Text>
          </View>
        ) : (
          tickets.map(renderTicket)
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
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
  backText: {
    fontSize: 30,
    lineHeight: 34,
    color: '#174B3A',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1D2924',
  },
  subtitle: {
    fontSize: 12,
    color: '#758078',
    marginTop: 3,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 55,
  },
  introCard: {
    backgroundColor: '#174B3A',
    borderRadius: 23,
    padding: 23,
    marginBottom: 24,
  },
  introTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  introDescription: {
    color: '#E0EAE4',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  newTicketButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 16,
  },
  newTicketButtonText: {
    color: '#174B3A',
    fontSize: 13,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 17,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E5EAE6',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1D2924',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#34443B',
    marginTop: 16,
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DCE4DE',
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1D2924',
    backgroundColor: '#FFFFFF',
  },
  descriptionInput: {
    minHeight: 135,
  },
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOption: {
    borderWidth: 1,
    borderColor: '#DCE4DE',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FFFFFF',
  },
  categoryOptionActive: {
    backgroundColor: '#E8F1EB',
    borderColor: '#174B3A',
  },
  categoryOptionText: {
    color: '#5C6961',
    fontSize: 12,
    fontWeight: '500',
  },
  categoryOptionTextActive: {
    color: '#174B3A',
    fontWeight: '700',
  },
  submitButton: {
    backgroundColor: '#174B3A',
    borderRadius: 11,
    padding: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    color: '#B42318',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ticketCount: {
    marginLeft: 9,
    backgroundColor: '#E7EEE9',
    color: '#174B3A',
    overflow: 'hidden',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    fontSize: 12,
    fontWeight: '700',
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E5EAE6',
    padding: 18,
    marginBottom: 14,
    shadowColor: '#174B3A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.065,
    shadowRadius: 12,
    elevation: 3,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 23,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#E5EAE6',
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#174B3A',
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#758078',
    marginTop: 4,
    textAlign: 'center',
  },
  ticketTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 9,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#A66B16',
  },
  category: {
    color: '#758078',
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  ticketSubject: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '800',
    color: '#1D2924',
    marginTop: 14,
  },
  ticketDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: '#68766E',
    marginTop: 5,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F2F0',
    marginTop: 13,
    paddingTop: 11,
  },
  ticketDate: {
    fontSize: 11,
    color: '#89938D',
  },
  viewDetails: {
    color: '#174B3A',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E5EAE6',
    padding: 22,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#1D2924',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyDescription: {
    color: '#758078',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },
  loader: {
    marginTop: 30,
  },
  retryButton: {
    marginTop: 12,
    padding: 10,
  },
  retryText: {
    color: '#174B3A',
    fontWeight: '700',
  },
});
