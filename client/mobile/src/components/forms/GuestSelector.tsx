import React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

interface GuestSelectorProps {
  rooms: number;
  adults: number;
  children: number;
  onRoomsChange: (value: number) => void;
  onAdultsChange: (value: number) => void;
  onChildrenChange: (value: number) => void;
  minRooms?: number;
  maxRooms?: number;
  minAdults?: number;
  maxAdults?: number;
  maxChildren?: number;
  style?: ViewStyle;
  disabled?: boolean;
}

export default function GuestSelector({
  rooms,
  adults,
  children,
  onRoomsChange,
  onAdultsChange,
  onChildrenChange,
  minRooms = 1,
  maxRooms = 10,
  minAdults = 1,
  maxAdults = 20,
  maxChildren = 10,
  style,
  disabled = false,
}: GuestSelectorProps) {
  const controls = [
    {
      label: 'Rooms',
      description: 'Number of rooms',
      value: rooms,
      minimum: minRooms,
      maximum: maxRooms,
      onChange: onRoomsChange,
    },
    {
      label: 'Adults',
      description: 'Ages 13 or above',
      value: adults,
      minimum: minAdults,
      maximum: maxAdults,
      onChange: onAdultsChange,
    },
    {
      label: 'Children',
      description: 'Ages 0–12',
      value: children,
      minimum: 0,
      maximum: maxChildren,
      onChange: onChildrenChange,
    },
  ];

  return (
    <View style={[styles.container, style]}>
      {controls.map((control, index) => (
        <View
          key={control.label}
          style={[styles.row, index < controls.length - 1 && styles.divider]}
        >
          <View style={styles.labelContainer}>
            <Text style={styles.label}>{control.label}</Text>
            <Text style={styles.description}>{control.description}</Text>
          </View>

          <View style={styles.counter}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Decrease ${control.label.toLowerCase()}`}
              accessibilityState={{
                disabled: disabled || control.value <= control.minimum,
              }}
              disabled={disabled || control.value <= control.minimum}
              onPress={() => control.onChange(Math.max(control.minimum, control.value - 1))}
              style={({ pressed }) => [
                styles.counterButton,
                control.value <= control.minimum && styles.inactiveButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.counterText}>−</Text>
            </Pressable>

            <Text style={styles.value}>{control.value}</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Increase ${control.label.toLowerCase()}`}
              accessibilityState={{
                disabled: disabled || control.value >= control.maximum,
              }}
              disabled={disabled || control.value >= control.maximum}
              onPress={() => control.onChange(Math.min(control.maximum, control.value + 1))}
              style={({ pressed }) => [
                styles.counterButton,
                control.value >= control.maximum && styles.inactiveButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.counterText}>+</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EBE7',
    borderRadius: 18,
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1EE',
  },
  labelContainer: {
    flex: 1,
  },
  label: {
    color: '#17211D',
    fontSize: 14,
    fontWeight: '800',
  },
  description: {
    color: '#84918A',
    fontSize: 11,
    marginTop: 4,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  counterButton: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCE6DF',
    backgroundColor: '#F5F8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveButton: {
    opacity: 0.35,
  },
  counterText: {
    color: '#174B3A',
    fontSize: 20,
    fontWeight: '700',
  },
  value: {
    minWidth: 18,
    textAlign: 'center',
    color: '#17211D',
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.65,
  },
});
