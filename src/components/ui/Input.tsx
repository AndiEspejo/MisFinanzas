import React from 'react';
import {
  TextInput as RNTextInput,
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextInputProps as RNTextInputProps,
  TouchableOpacity,
} from 'react-native';
import { Colors, FontSize, BorderRadius, Spacing } from '../../constants/theme';

interface TextInputProps extends RNTextInputProps {
  label?: string;
  error?: string;
  leftIcon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

export const TextInput: React.FC<TextInputProps> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  style,
  ...props
}) => {
  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputContainer, error && styles.inputError]}>
        {leftIcon && <Text style={styles.leftIcon}>{leftIcon}</Text>}
        <RNTextInput
          style={[styles.input, style]}
          placeholderTextColor={Colors.textTertiary}
          {...props}
        />
        {rightIcon && (
          <TouchableOpacity onPress={onRightIconPress} disabled={!onRightIconPress}>
            <Text style={styles.rightIcon}>{rightIcon}</Text>
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

interface AmountInputProps {
  value: string;
  onChangeText: (text: string) => void;
  currency: 'COP' | 'USD';
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  value,
  onChangeText,
  currency,
  label,
  error,
  containerStyle,
}) => {
  const handleChange = (text: string) => {
    // Solo permitir números
    const numericValue = text.replace(/[^0-9]/g, '');
    onChangeText(numericValue);
  };

  const formatDisplayValue = (val: string): string => {
    if (!val) return '';
    const num = parseInt(val, 10);
    if (isNaN(num)) return '';

    if (currency === 'COP') {
      return new Intl.NumberFormat('es-CO').format(num);
    }
    // Para USD, mostrar con decimales
    const dollars = num / 100;
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(dollars);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.amountContainer, error && styles.inputError]}>
        <Text style={styles.currencySymbol}>{currency === 'COP' ? '$' : 'US$'}</Text>
        <RNTextInput
          style={styles.amountInput}
          value={formatDisplayValue(value)}
          onChangeText={handleChange}
          keyboardType="numeric"
          placeholderTextColor={Colors.textTertiary}
          placeholder="0"
          editable={true}
          selectTextOnFocus={true}
        />
        <Text style={styles.currencyCode}>{currency}</Text>
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
  },
  inputError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.md,
    paddingVertical: Spacing.sm + 4,
  },
  leftIcon: {
    fontSize: FontSize.lg,
    marginRight: Spacing.sm,
  },
  rightIcon: {
    fontSize: FontSize.lg,
    marginLeft: Spacing.sm,
  },
  errorText: {
    color: Colors.error,
    fontSize: FontSize.xs,
    marginTop: Spacing.xs,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  currencySymbol: {
    fontSize: FontSize.xl,
    color: Colors.primary,
    fontWeight: 'bold',
    marginRight: Spacing.xs,
  },
  amountInput: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    paddingVertical: Spacing.xs,
  },
  currencyCode: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginLeft: Spacing.sm,
  },
});
