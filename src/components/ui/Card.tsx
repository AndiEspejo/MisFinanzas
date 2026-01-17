import React, { memo } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, FontSize, BorderRadius, Spacing, Shadow } from '../../constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  gradient?: boolean;
  gradientColors?: readonly [string, string, ...string[]];
}

/**
 * Card component - memoized for performance
 */
export const Card: React.FC<CardProps> = memo(({
  children,
  style,
  gradient = false,
  gradientColors = [Colors.primary, Colors.primaryDark] as const,
}) => {
  if (gradient) {
    return (
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, style]}
      >
        {children}
      </LinearGradient>
    );
  }

  return <View style={[styles.card, style]}>{children}</View>;
});

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: string;
  color?: string;
  gradient?: boolean;
  gradientColors?: readonly [string, string, ...string[]];
}

/**
 * StatCard component - memoized for performance
 */
export const StatCard: React.FC<StatCardProps> = memo(({
  title,
  value,
  subtitle,
  icon,
  color,
  gradient = false,
  gradientColors,
}) => {
  const content = (
    <>
      <View style={styles.statHeader}>
        {icon && <Text style={styles.statIcon}>{icon}</Text>}
        <Text style={[styles.statTitle, gradient && styles.statTitleLight]}>{title}</Text>
      </View>
      <Text style={[styles.statValue, gradient && styles.statValueLight, color && { color }]}>
        {value}
      </Text>
      {subtitle && (
        <Text style={[styles.statSubtitle, gradient && styles.statSubtitleLight]}>
          {subtitle}
        </Text>
      )}
    </>
  );

  if (gradient && gradientColors) {
    return (
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.statCard}
      >
        {content}
      </LinearGradient>
    );
  }

  return <View style={styles.statCard}>{content}</View>;
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadow.medium,
  },
  statCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    minWidth: 140,
    ...Shadow.small,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  statIcon: {
    fontSize: FontSize.lg,
    marginRight: Spacing.xs,
  },
  statTitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  statTitleLight: {
    color: 'rgba(255,255,255,0.8)',
  },
  statValue: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  statValueLight: {
    color: Colors.text,
  },
  statSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: Spacing.xs,
  },
  statSubtitleLight: {
    color: 'rgba(255,255,255,0.6)',
  },
});
