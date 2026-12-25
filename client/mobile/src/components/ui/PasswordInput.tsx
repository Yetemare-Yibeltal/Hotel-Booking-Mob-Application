import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

interface PasswordInputProps extends Omit<TextInputProps, 'secureTextEntry' | 'right'> {
  label?: string;
  error?: string;
  containerStyle?: object;
}

export default function PasswordInput({
  label,
  error,
  containerStyle,
  style,
  ...textInputProps
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={[styles.inputContainer, error && styles.inputError]}>
        <TextInput
          {...textInputProps}
          secureTextEntry={!visible}
          placeholderTextColor="#84918A"
          style={[styles.input, style]}
          accessibilityLabel={label || 'Password'}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          accessibilityState={{ selected: visible }}
          hitSlop={10}
          onPress={() => setVisible((current) => !current)}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>{visible ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 7,
  },
  label: {
    color: '#26352D',
    fontSize: 13,
    fontWeight: '700',
  },
  inputContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6EBE7',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
  },
  inputError: {
    borderColor: '#C94B4B',
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: '#17211D',
    fontSize: 14,
    paddingVertical: 13,
  },
  toggle: {
    paddingHorizontal: 7,
    paddingVertical: 9,
  },
  toggleText: {
    color: '#174B3A',
    fontSize: 12,
    fontWeight: '800',
  },
  errorText: {
    color: '#C94B4B',
    fontSize: 11,
    fontWeight: '600',
  },
});
