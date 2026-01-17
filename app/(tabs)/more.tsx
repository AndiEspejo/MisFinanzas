import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../src/constants/theme';

interface MenuItemProps {
  icon: string;
  title: string;
  subtitle: string;
  color: string;
  onPress: () => void;
}

const MenuItem = ({ icon, title, subtitle, color, onPress }: MenuItemProps) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.menuIcon, { backgroundColor: color + '20' }]}>
      <Text style={styles.menuIconText}>{icon}</Text>
    </View>
    <View style={styles.menuContent}>
      <Text style={styles.menuTitle}>{title}</Text>
      <Text style={styles.menuSubtitle}>{subtitle}</Text>
    </View>
    <Text style={styles.menuArrow}>›</Text>
  </TouchableOpacity>
);

export default function MoreScreen() {
  const menuItems = [
    {
      icon: '�',
      title: 'Importar Extracto',
      subtitle: 'Analiza tus gastos de banco, Airtm, Dollar App',
      color: Colors.info,
      route: '/import-csv',
    },
    {
      icon: '�💵',
      title: 'Ingresos',
      subtitle: 'Registra y gestiona tus ingresos',
      color: Colors.income,
      route: '/income-screen',
    },
    {
      icon: '🎯',
      title: 'Metas de Ahorro',
      subtitle: 'Seguimiento de tus objetivos financieros',
      color: Colors.primary,
      route: '/goals-screen',
    },
    {
      icon: '📈',
      title: 'Tendencias',
      subtitle: 'Analiza tus patrones de gasto',
      color: Colors.info,
      route: '/trends-screen',
    },
    {
      icon: '⚙️',
      title: 'Ajustes',
      subtitle: 'Configuración de la aplicación',
      color: Colors.textSecondary,
      route: '/settings-screen',
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Más opciones</Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.menuCard}>
          {menuItems.map((item, index) => (
            <React.Fragment key={item.route}>
              <MenuItem
                icon={item.icon}
                title={item.title}
                subtitle={item.subtitle}
                color={item.color}
                onPress={() => router.push(item.route as any)}
              />
              {index < menuItems.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </View>

        {/* Sección de información */}
        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>MisFinanzas</Text>
          <Text style={styles.infoVersion}>Versión 1.0.0</Text>
          <Text style={styles.infoDescription}>
            Tu app personal para el control de gastos, ingresos y ahorros.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: 0,
  },
  menuCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconText: {
    fontSize: 24,
  },
  menuContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  menuTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  menuSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  menuArrow: {
    fontSize: 24,
    color: Colors.textTertiary,
    fontWeight: '300',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: 76,
  },
  infoSection: {
    marginTop: Spacing.xl,
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  infoTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primary,
  },
  infoVersion: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginTop: Spacing.xs,
  },
  infoDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
});
