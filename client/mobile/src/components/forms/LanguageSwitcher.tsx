import React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

export type AppLanguage = 'en' | 'am';

interface LanguageSwitcherProps {
  value: AppLanguage;
  onChange: (language: AppLanguage) => void;
  disabled?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}

const LANGUAGES: {
  code: AppLanguage;
  label: string;
  nativeLabel: string;
}[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'am', label: 'Amharic', nativeLabel: 'አማርኛ' },
];

export default function LanguageSwitcher({
  value,
  onChange,
  disabled = false,
  compact = false,
  style,
}: LanguageSwitcherProps) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.container, compact && styles.compactContainer, style]}
    >
      {LANGUAGES.map((language) => {
        const selected = value === language.code;

        return (
          <Pressable
            key={language.code}
            accessibilityRole="radio"
            accessibilityLabel={language.label}
            accessibilityState={{
              selected,
              disabled,
            }}
            disabled={disabled}
            onPress={() => onChange(language.code)}
            style={({ pressed }) => [
              styles.option,
              compact && styles.compactOption,
              selected && styles.selectedOption,
              pressed && !disabled && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                compact && styles.compactText,
                selected && styles.selectedText,
              ]}
            >
              {language.nativeLabel}
            </Text>

            {selected ? <View style={styles.selectedIndicator} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F1',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  compactContainer: {
    borderRadius: 11,
    padding: 3,
  },
  option: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 11,
    paddingHorizontal: 12,
  },
  compactOption: {
    minHeight: 34,
    borderRadius: 9,
    paddingHorizontal: 9,
  },
  selectedOption: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#17211D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  optionText: {
    color: '#68766D',
    fontSize: 13,
    fontWeight: '700',
  },
  compactText: {
    fontSize: 11,
  },
  selectedText: {
    color: '#174B3A',
    fontWeight: '900',
  },
  selectedIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D6AC62',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
});
