import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput as NativeTextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { colors, radius, spacing, fontSize, fontWeight } from '../../theme';

export interface AppTextInputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  error?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export const TextInput = forwardRef<NativeTextInput, AppTextInputProps>(
  (
    {
      label,
      helperText,
      error,
      leftAdornment,
      rightAdornment,
      containerStyle,
      inputStyle,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [focused, setFocused] = useState(false);
    const hasError = Boolean(error);

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? <Text style={styles.label}>{label}</Text> : null}

        <View
          style={[
            styles.inputWrapper,
            focused && styles.focused,
            hasError && styles.errorBorder,
            props.editable === false && styles.readOnly,
          ]}
        >
          {leftAdornment ? <View style={styles.adornment}>{leftAdornment}</View> : null}

          <NativeTextInput
            ref={ref}
            {...props}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[styles.input, inputStyle]}
          />

          {rightAdornment ? <View style={styles.adornment}>{rightAdornment}</View> : null}
        </View>

        {hasError || helperText ? (
          <Text style={[styles.helper, hasError && styles.errorText]}>{error || helperText}</Text>
        ) : null}
      </View>
    );
  },
);

TextInput.displayName = 'TextInput';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: spacing.sm,
  },
  label: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  inputWrapper: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  focused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  errorBorder: {
    borderColor: colors.danger,
  },
  readOnly: {
    backgroundColor: colors.surfaceSecondary,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    color: colors.text,
    fontSize: fontSize.md,
    paddingVertical: spacing.md,
  },
  adornment: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  helper: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
  },
  errorText: {
    color: colors.danger,
  },
});

export default TextInput;
