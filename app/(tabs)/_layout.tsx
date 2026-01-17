import React, { memo } from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Colors, FontSize } from '../../src/constants/theme';

// SVG-like icons usando View y estilos - MEMOIZADOS
const DashboardIcon = memo(({ focused }: { focused: boolean }) => (
  <View style={styles.svgContainer}>
    <View style={[styles.dashGrid, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]}>
      <View style={[styles.dashCell, styles.dashCellTopLeft]} />
      <View style={[styles.dashCell, styles.dashCellTopRight]} />
      <View style={[styles.dashCell, styles.dashCellBottom]} />
    </View>
  </View>
));

const ExpensesIcon = memo(({ focused }: { focused: boolean }) => (
  <View style={styles.svgContainer}>
    <View style={[styles.expenseIcon, { borderColor: focused ? Colors.primary : Colors.textTertiary }]}>
      <View style={[styles.expenseLine, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
      <View style={[styles.expenseLine, styles.expenseLineShort, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
    </View>
  </View>
));

const AccountsIcon = memo(({ focused }: { focused: boolean }) => (
  <View style={styles.svgContainer}>
    <View style={[styles.accountsIcon, { borderColor: focused ? Colors.primary : Colors.textTertiary }]}>
      <View style={[styles.accountsDot, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
      <View style={[styles.accountsDot, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
    </View>
  </View>
));

const BudgetsIcon = memo(({ focused }: { focused: boolean }) => (
  <View style={styles.svgContainer}>
    <View style={[styles.budgetIcon, { borderColor: focused ? Colors.primary : Colors.textTertiary }]}>
      <View style={[styles.budgetBar, { backgroundColor: focused ? Colors.primary : Colors.textTertiary, height: 6 }]} />
      <View style={[styles.budgetBar, { backgroundColor: focused ? Colors.primary : Colors.textTertiary, height: 10 }]} />
      <View style={[styles.budgetBar, { backgroundColor: focused ? Colors.primary : Colors.textTertiary, height: 14 }]} />
    </View>
  </View>
));

const MoreIcon = memo(({ focused }: { focused: boolean }) => (
  <View style={styles.svgContainer}>
    <View style={styles.moreIcon}>
      <View style={[styles.moreDot, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
      <View style={[styles.moreDot, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
      <View style={[styles.moreDot, { backgroundColor: focused ? Colors.primary : Colors.textTertiary }]} />
    </View>
  </View>
));

// Map de iconos para evitar condiciones en render
const ICON_MAP: Record<string, React.ComponentType<{ focused: boolean }>> = {
  dashboard: DashboardIcon,
  expenses: ExpensesIcon,
  accounts: AccountsIcon,
  budgets: BudgetsIcon,
  more: MoreIcon,
};

// Componente para los iconos de tabs - MEMOIZADO
const TabIcon = memo(({ icon, focused }: { icon: string; focused: boolean }) => {
  const IconComponent = ICON_MAP[icon];
  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
      <View style={styles.iconText}>
        <View style={styles.icon}>
          {IconComponent && <IconComponent focused={focused} />}
        </View>
      </View>
    </View>
  );
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused }) => <TabIcon icon="dashboard" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: 'Gastos',
          tabBarIcon: ({ focused }) => <TabIcon icon="expenses" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="accounts"
        options={{
          title: 'Cuentas',
          tabBarIcon: ({ focused }) => <TabIcon icon="accounts" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="budgets"
        options={{
          title: 'Presupuesto',
          tabBarIcon: ({ focused }) => <TabIcon icon="budgets" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'Más',
          tabBarIcon: ({ focused }) => <TabIcon icon="more" focused={focused} />,
        }}
      />
      {/* Pantallas ocultas de la barra de tabs */}
      <Tabs.Screen
        name="income"
        options={{
          href: null, // Oculta de la barra de tabs
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="savings"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="trends"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    height: 85,
    paddingTop: 8,
    paddingBottom: 25,
  },
  tabLabel: {
    fontSize: FontSize.xs,
    fontWeight: '500',
  },
  iconContainer: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainerActive: {},
  iconText: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Dashboard Icon
  dashGrid: {
    width: 20,
    height: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 4,
  },
  dashCell: {
    backgroundColor: Colors.background,
    margin: 1,
  },
  dashCellTopLeft: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  dashCellTopRight: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  dashCellBottom: {
    width: 18,
    height: 8,
    borderRadius: 2,
  },
  // Expenses Icon
  expenseIcon: {
    width: 18,
    height: 20,
    borderWidth: 2,
    borderRadius: 3,
    padding: 3,
    justifyContent: 'center',
  },
  expenseLine: {
    height: 2,
    borderRadius: 1,
    marginVertical: 1,
  },
  expenseLineShort: {
    width: '60%',
  },
  // Income Icon
  incomeIcon: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomePlus: {
    position: 'absolute',
    width: 10,
    height: 2,
    borderRadius: 1,
  },
  incomePlusV: {
    position: 'absolute',
    width: 2,
    height: 10,
    borderRadius: 1,
  },
  // Cards Icon
  cardIcon: {
    width: 22,
    height: 16,
    borderWidth: 2,
    borderRadius: 3,
    justifyContent: 'flex-start',
  },
  cardStripe: {
    width: '100%',
    height: 4,
    marginTop: 3,
  },
  // Savings Icon
  savingsIcon: {
    width: 18,
    height: 16,
    borderRadius: 3,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    alignItems: 'center',
    marginTop: 4,
  },
  savingsSlot: {
    width: 10,
    height: 3,
    backgroundColor: Colors.background,
    position: 'absolute',
    top: -3,
    borderRadius: 1,
  },
  // Goals Icon
  goalsIcon: {
    width: 20,
    height: 20,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
  },
  goalsFlag: {
    width: 12,
    height: 8,
    position: 'absolute',
    top: 2,
    left: 4,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  goalsPole: {
    width: 2,
    height: 18,
    position: 'absolute',
    left: 2,
    bottom: 0,
    borderRadius: 1,
  },
  // Budget Icon
  budgetIcon: {
    width: 22,
    height: 20,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    borderBottomWidth: 2,
  },
  budgetBar: {
    width: 4,
    borderRadius: 1,
  },
  // Accounts Icon (wallet)
  accountsIcon: {
    width: 22,
    height: 18,
    borderWidth: 2,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  accountsDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  // More Icon (three dots)
  moreIcon: {
    width: 20,
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  moreDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
