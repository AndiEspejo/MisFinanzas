import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, FontSize, BorderRadius, Spacing } from '../../constants/theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'small' | 'medium' | 'large';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  icon,
  style,
  textStyle,
  fullWidth = false,
}) => {
  const isDisabled = disabled || loading;

  const sizeStyles = {
    small: { paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md },
    medium: { paddingVertical: Spacing.sm + 2, paddingHorizontal: Spacing.lg },
    large: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl },
  };

  const textSizeStyles = {
    small: { fontSize: FontSize.sm },
    medium: { fontSize: FontSize.md },
    large: { fontSize: FontSize.lg },
  };

  const getButtonStyle = (): ViewStyle => {
    const base: ViewStyle = {
      ...sizeStyles[size],
      borderRadius: BorderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      opacity: isDisabled ? 0.5 : 1,
    };

    if (fullWidth) {
      base.width = '100%';
    }

    switch (variant) {
      case 'secondary':
        return { ...base, backgroundColor: Colors.backgroundTertiary };
      case 'outline':
        return { ...base, backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.primary };
      case 'ghost':
        return { ...base, backgroundColor: 'transparent' };
      case 'danger':
        return { ...base, backgroundColor: Colors.error };
      default:
        return base;
    }
  };

  const getTextStyle = (): TextStyle => {
    const base: TextStyle = {
      ...textSizeStyles[size],
      fontWeight: '600',
    };

    switch (variant) {
      case 'secondary':
        return { ...base, color: Colors.text };
      case 'outline':
        return { ...base, color: Colors.primary };
      case 'ghost':
        return { ...base, color: Colors.primary };
      case 'danger':
        return { ...base, color: Colors.text };
      default:
        return { ...base, color: Colors.text };
    }
  };

  const buttonStyle = getButtonStyle();
  const finalTextStyle = getTextStyle();

  const content = (
    <>
      {loading ? (
        <ActivityIndicator size="small" color={finalTextStyle.color} />
      ) : (
        <>
          {icon && <Text style={[styles.icon, { color: finalTextStyle.color }]}>{icon}</Text>}
          <Text style={[finalTextStyle, textStyle]}>{title}</Text>
        </>
      )}
    </>
  );

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.8}
        style={style}
      >
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark] as const}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[buttonStyle, style]}
        >
          {content}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[buttonStyle, style]}
    >
      {content}
    </TouchableOpacity>
  );
};

interface IconButtonProps {
  icon: string;
  onPress: () => void;
  size?: number;
  color?: string;
  backgroundColor?: string;
  disabled?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  size = 44,
  color = Colors.text,
  backgroundColor = Colors.backgroundTertiary,
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Text style={[styles.iconButtonText, { color, fontSize: size * 0.5 }]}>{icon}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  icon: {
    fontSize: FontSize.lg,
    marginRight: Spacing.xs,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonText: {
    textAlign: 'center',
  },
});
