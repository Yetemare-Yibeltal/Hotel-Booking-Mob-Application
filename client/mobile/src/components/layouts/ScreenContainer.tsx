import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface ScreenContainerProps {
  children: React.ReactNode;
  scroll?: boolean;
  safeArea?: boolean;
  keyboardAvoiding?: boolean;
  backgroundColor?: string;
  contentStyle?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scrollViewProps?: ScrollViewProps;
  horizontalPadding?: number;
  verticalPadding?: number;
  maxWidth?: number;
  edges?: Edge[];
}

export default function ScreenContainer({
  children,
  scroll = false,
  safeArea = true,
  keyboardAvoiding = false,
  backgroundColor = '#F5F7F5',
  contentStyle,
  containerStyle,
  scrollViewProps,
  horizontalPadding = 20,
  verticalPadding = 20,
  maxWidth = 1120,
  edges = ['top', 'left', 'right'],
}: ScreenContainerProps) {
  const content = (
    <View
      style={[
        styles.content,
        {
          maxWidth,
          paddingHorizontal: horizontalPadding,
          paddingVertical: verticalPadding,
        },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const body = scroll ? (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...scrollViewProps}
    >
      {content}
    </ScrollView>
  ) : (
    <View style={styles.flex}>{content}</View>
  );

  const safeContent = safeArea ? (
    <SafeAreaView style={styles.flex} edges={edges}>
      {body}
    </SafeAreaView>
  ) : (
    body
  );

  return (
    <View style={[styles.root, { backgroundColor }, containerStyle]}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {safeContent}
        </KeyboardAvoidingView>
      ) : (
        safeContent
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  content: {
    width: '100%',
    flexGrow: 1,
  },
});
