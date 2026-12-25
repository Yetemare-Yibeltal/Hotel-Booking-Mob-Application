import React from 'react';
import PrimaryButton, { type PrimaryButtonProps } from './PrimaryButton';

export type SecondaryButtonProps = Omit<PrimaryButtonProps, 'variant'>;

export function SecondaryButton(props: SecondaryButtonProps) {
  return <PrimaryButton {...props} variant="outline" />;
}

export default SecondaryButton;
