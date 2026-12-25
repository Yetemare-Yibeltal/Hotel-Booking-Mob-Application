import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';

type DateField = 'checkIn' | 'checkOut';

interface DateRangePickerProps {
  checkInDate: string;
  checkOutDate: string;
  onCheckInChange: (date: string) => void;
  onCheckOutChange: (date: string) => void;
  minDate?: string;
  disabled?: boolean;
  style?: ViewStyle;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const pad = (value: number) => String(value).padStart(2, '0');

const toDateString = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const parseDate = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  return toDateString(date) === value ? date : null;
};

const formatDate = (value: string) => {
  const date = parseDate(value);
  if (!date) return 'Select date';

  return date.toLocaleDateString('en-ET', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function DateRangePicker({
  checkInDate,
  checkOutDate,
  onCheckInChange,
  onCheckOutChange,
  minDate = toDateString(new Date()),
  disabled = false,
  style,
}: DateRangePickerProps) {
  const [visible, setVisible] = useState(false);
  const [activeField, setActiveField] = useState<DateField>('checkIn');

  const today = parseDate(minDate) ?? new Date();
  const initialDate = parseDate(checkInDate) ?? parseDate(checkOutDate) ?? today;

  const [visibleMonth, setVisibleMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );

  const selectedDate = activeField === 'checkIn' ? checkInDate : checkOutDate;

  const calendarDays = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return [
      ...Array.from({ length: firstDay }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
  }, [visibleMonth]);

  const minimumAllowed =
    activeField === 'checkIn'
      ? minDate
      : checkInDate && checkInDate >= minDate
        ? checkInDate
        : minDate;

  const openCalendar = (field: DateField) => {
    if (disabled) return;

    setActiveField(field);

    const current = parseDate(field === 'checkIn' ? checkInDate : checkOutDate);

    const fallback = parseDate(field === 'checkOut' ? checkInDate : minDate) ?? today;

    const initial = current ?? fallback;

    setVisibleMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
    setVisible(true);
  };

  const selectDate = (day: number) => {
    const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);

    const value = toDateString(date);

    if (value < minimumAllowed) return;

    if (activeField === 'checkIn') {
      onCheckInChange(value);

      if (checkOutDate && checkOutDate <= value) {
        const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
        onCheckOutChange(toDateString(nextDay));
      }
    } else {
      onCheckOutChange(value);
    }

    setVisible(false);
  };

  const changeMonth = (amount: number) => {
    setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + amount, 1));
  };

  const monthLabel = visibleMonth.toLocaleDateString('en-ET', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <View style={[styles.container, style]}>
      <View style={styles.dateRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose check-in date, ${formatDate(checkInDate)}`}
          disabled={disabled}
          onPress={() => openCalendar('checkIn')}
          style={styles.dateCard}
        >
          <Text style={styles.fieldLabel}>CHECK-IN</Text>
          <Text style={styles.dateValue}>{formatDate(checkInDate)}</Text>
        </Pressable>

        <View style={styles.arrowContainer}>
          <Text style={styles.arrow}>→</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose check-out date, ${formatDate(checkOutDate)}`}
          disabled={disabled}
          onPress={() => openCalendar('checkOut')}
          style={styles.dateCard}
        >
          <Text style={styles.fieldLabel}>CHECK-OUT</Text>
          <Text style={styles.dateValue}>{formatDate(checkOutDate)}</Text>
        </Pressable>
      </View>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)} />

          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {activeField === 'checkIn' ? 'Check-in date' : 'Check-out date'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  Select your {activeField === 'checkIn' ? 'arrival' : 'departure'} date
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close calendar"
                onPress={() => setVisible(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            <View style={styles.monthHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                onPress={() => changeMonth(-1)}
                style={styles.monthButton}
              >
                <Text style={styles.monthArrow}>‹</Text>
              </Pressable>

              <Text style={styles.monthTitle}>{monthLabel}</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                onPress={() => changeMonth(1)}
                style={styles.monthButton}
              >
                <Text style={styles.monthArrow}>›</Text>
              </Pressable>
            </View>

            <View style={styles.calendar}>
              {WEEKDAYS.map((day) => (
                <View key={day} style={styles.dayCell}>
                  <Text style={styles.weekday}>{day}</Text>
                </View>
              ))}

              {calendarDays.map((day, index) => {
                if (day === null) {
                  return <View key={`empty-${index}`} style={styles.dayCell} />;
                }

                const date = toDateString(
                  new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day),
                );

                const isSelected = date === selectedDate;
                const isDisabled = date < minimumAllowed;

                return (
                  <Pressable
                    key={date}
                    accessibilityRole="button"
                    accessibilityLabel={date}
                    accessibilityState={{
                      selected: isSelected,
                      disabled: isDisabled,
                    }}
                    disabled={isDisabled}
                    onPress={() => selectDate(day)}
                    style={[
                      styles.dayCell,
                      isSelected && styles.selectedDay,
                      isDisabled && styles.disabledDay,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.selectedDayText,
                        isDisabled && styles.disabledDayText,
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setVisible(false)}
              style={styles.doneButton}
            >
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EBE7',
    borderRadius: 15,
    padding: 13,
  },
  fieldLabel: {
    color: '#84918A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 7,
  },
  dateValue: {
    color: '#174B3A',
    fontSize: 13,
    fontWeight: '800',
  },
  arrowContainer: {
    width: 22,
    alignItems: 'center',
  },
  arrow: {
    color: '#84918A',
    fontSize: 17,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 27, 21, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modal: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  modalTitle: {
    color: '#17211D',
    fontSize: 19,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: '#84918A',
    fontSize: 12,
    marginTop: 5,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#174B3A',
    fontSize: 23,
    lineHeight: 26,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  monthTitle: {
    color: '#17211D',
    fontSize: 15,
    fontWeight: '800',
  },
  monthButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrow: {
    color: '#174B3A',
    fontSize: 25,
    lineHeight: 29,
  },
  calendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  weekday: {
    color: '#84918A',
    fontSize: 11,
    fontWeight: '800',
  },
  dayText: {
    color: '#26352D',
    fontSize: 13,
    fontWeight: '600',
  },
  selectedDay: {
    backgroundColor: '#174B3A',
  },
  selectedDayText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  disabledDay: {
    opacity: 0.35,
  },
  disabledDayText: {
    color: '#AAB3AC',
  },
  doneButton: {
    height: 50,
    backgroundColor: '#174B3A',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  doneText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
