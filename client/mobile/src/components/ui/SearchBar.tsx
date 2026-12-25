import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

export interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  clearAccessibilityLabel?: string;
  onSubmit?: () => void;
  onFilterPress?: () => void;
  filterCount?: number;
  showFilter?: boolean;
  disabled?: boolean;
  inputProps?: Omit<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'onSubmitEditing'>;
}

const COLORS = {
  primary: '#174B3A',
  light: '#E8F2ED',
  text: '#17211D',
  muted: '#84918A',
  border: '#E6EBE7',
  white: '#FFFFFF',
};

export default function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search hotels, destinations...',
  accessibilityLabel = 'Search',
  clearAccessibilityLabel = 'Clear search',
  onSubmit,
  onFilterPress,
  filterCount = 0,
  showFilter = false,
  disabled = false,
  inputProps,
}: SearchBarProps) {
  return (
    <View style={styles.wrapper}>
      <View style={[styles.container, disabled && styles.disabled]}>
        <Text style={styles.searchIcon}>⌕</Text>

        <TextInput
          {...inputProps}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.muted}
          editable={!disabled}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          accessibilityLabel={accessibilityLabel}
          style={styles.input}
        />

        {value.length > 0 && !disabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={clearAccessibilityLabel}
            hitSlop={10}
            onPress={() => onChangeText('')}
            style={styles.clearButton}
          >
            <Text style={styles.clearText}>×</Text>
          </Pressable>
        ) : null}
      </View>

      {showFilter ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            filterCount > 0 ? `Open filters, ${filterCount} active` : 'Open filters'
          }
          disabled={disabled || !onFilterPress}
          onPress={onFilterPress}
          style={({ pressed }) => [
            styles.filterButton,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
        >
          <Text style={styles.filterIcon}>☷</Text>
          {filterCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{filterCount > 99 ? '99+' : filterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  container: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 15,
  },
  searchIcon: {
    color: COLORS.primary,
    fontSize: 26,
    marginRight: 10,
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 12,
  },
  clearButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  clearText: {
    color: COLORS.primary,
    fontSize: 21,
    lineHeight: 24,
    fontWeight: '700',
  },
  filterButton: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterIcon: {
    color: COLORS.white,
    fontSize: 23,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#D6AC62',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
});
