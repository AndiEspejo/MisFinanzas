import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Share,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, FontSize, Spacing, BorderRadius } from '../constants/theme';
import { useAppStore } from '../stores/appStore';
import { useExpenseStore } from '../stores/expenseStore';
import { useAccountStore } from '../stores/accountStore';
import { useBudgetStore } from '../stores/budgetStore';
import { exportToCSV } from '../services/export';
import { formatCurrency } from '../services/currency';
import {
  hasGeminiApiKey,
  saveGeminiApiKey,
  getGeminiApiKey,
} from '../services/geminiService';
import { clearAllData, getDatabaseStats, recalculateSavingsBalances } from '../services/database';

export default function SettingsScreen() {
  const {
    biometricEnabled,
    biometricSupport,
    setBiometricEnabled,
    preferredCurrency,
    setPreferredCurrency,
    notificationDaysBefore,
    setNotificationDaysBefore,
  } = useAppStore();

  const { expenses, loadExpenses } = useExpenseStore();
  const { creditCards, savingsAccounts, loadAll } = useAccountStore();
  const { budgets, loadBudgets } = useBudgetStore();

  const [isExporting, setIsExporting] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isApiKeySaving, setIsApiKeySaving] = useState(false);

  useEffect(() => {
    checkGeminiApiKey();
  }, []);

  const checkGeminiApiKey = async () => {
    const hasKey = await hasGeminiApiKey();
    setHasApiKey(hasKey);
  };

  const handleApiKeyPress = async () => {
    if (hasApiKey) {
      Alert.alert(
        'API Key configurada',
        '¿Qué deseas hacer?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { 
            text: 'Cambiar API Key', 
            onPress: () => {
              setApiKeyInput('');
              setShowApiKeyModal(true);
            }
          },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: async () => {
              await saveGeminiApiKey('');
              setHasApiKey(false);
              Alert.alert('Eliminada', 'La API key ha sido eliminada');
            },
          },
        ]
      );
    } else {
      setShowApiKeyModal(true);
    }
  };

  const handleSaveApiKey = async () => {
    if (!apiKeyInput.trim()) {
      Alert.alert('Error', 'Por favor ingresa tu API key');
      return;
    }

    setIsApiKeySaving(true);
    try {
      await saveGeminiApiKey(apiKeyInput.trim());
      setHasApiKey(true);
      setShowApiKeyModal(false);
      setApiKeyInput('');
      Alert.alert('Éxito', 'API key guardada correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la API key');
    } finally {
      setIsApiKeySaving(false);
    }
  };

  const handleBiometricToggle = async (value: boolean) => {
    if (value && !biometricSupport?.available) {
      Alert.alert(
        'No disponible',
        'Tu dispositivo no soporta autenticación biométrica'
      );
      return;
    }
    await setBiometricEnabled(value);
  };

  const handleCurrencyChange = async () => {
    const newCurrency = preferredCurrency === 'COP' ? 'USD' : 'COP';
    await setPreferredCurrency(newCurrency);
  };

  const handleNotificationDaysChange = async () => {
    Alert.alert(
      'Días de anticipación',
      'Selecciona cuántos días antes recibir recordatorios',
      [1, 2, 3, 5, 7].map((days) => ({
        text: `${days} día${days > 1 ? 's' : ''}`,
        onPress: () => setNotificationDaysBefore(days),
      }))
    );
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const csvContent = await exportToCSV(expenses, creditCards, savingsAccounts);
      await Share.share({
        message: csvContent,
        title: 'Mis Finanzas - Exportación de datos',
      });
    } catch (error) {
      Alert.alert('Error', 'No se pudo exportar los datos');
    } finally {
      setIsExporting(false);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      '⚠️ ¿Borrar todos los datos?',
      'Esta acción no se puede deshacer. Se eliminarán TODOS tus gastos, ingresos, tarjetas, cuentas, presupuestos y metas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearAllData();
              // Recargar los stores
              await loadExpenses();
              await loadAll();
              await loadBudgets();
              Alert.alert('✅ Datos borrados', 'Todos tus datos han sido eliminados correctamente');
            } catch (error) {
              Alert.alert('Error', 'No se pudieron borrar los datos');
              console.error('Error clearing data:', error);
            }
          },
        },
      ]
    );
  };

  const handleRecalculateBalances = () => {
    Alert.alert(
      '🔄 Recalcular saldos',
      'Esta opción recalcula el saldo de todas las cuentas de ahorro basándose en los ingresos y gastos registrados. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Recalcular',
          onPress: async () => {
            try {
              await recalculateSavingsBalances();
              await loadAll();
              Alert.alert('✅ Saldos actualizados', 'Los saldos de las cuentas han sido recalculados correctamente');
            } catch (error) {
              Alert.alert('Error', 'No se pudieron recalcular los saldos');
              console.error('Error recalculating balances:', error);
            }
          },
        },
      ]
    );
  };

  const stats = {
    totalExpenses: expenses.length,
    totalCards: creditCards.length,
    totalAccounts: savingsAccounts.length,
    totalBudgets: budgets.length,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Configuración</Text>

        {/* Seguridad */}
        <Text style={styles.sectionTitle}>Seguridad</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Face ID / Touch ID</Text>
              <Text style={styles.settingDescription}>
                {biometricSupport?.available
                  ? biometricSupport.hasFaceId ? 'Face ID disponible' : biometricSupport.hasTouchId ? 'Touch ID disponible' : 'Biometría disponible'
                  : 'No disponible en este dispositivo'}
              </Text>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor={Colors.text}
              disabled={!biometricSupport?.available}
            />
          </View>
        </View>

        {/* Preferencias */}
        <Text style={styles.sectionTitle}>Preferencias</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.settingRow} onPress={handleCurrencyChange}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Moneda principal</Text>
              <Text style={styles.settingDescription}>
                Moneda predeterminada para nuevos registros
              </Text>
            </View>
            <View style={styles.valueContainer}>
              <Text style={styles.valueText}>{preferredCurrency}</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.settingRow} onPress={handleNotificationDaysChange}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Recordatorios</Text>
              <Text style={styles.settingDescription}>
                Días antes de fecha de corte/pago
              </Text>
            </View>
            <View style={styles.valueContainer}>
              <Text style={styles.valueText}>{notificationDaysBefore} días</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Integraciones */}
        <Text style={styles.sectionTitle}>Integraciones</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.settingRow} onPress={handleApiKeyPress}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>OpenAI GPT-5 Mini</Text>
              <Text style={styles.settingDescription}>
                {hasApiKey 
                  ? 'Configurado ✓ - Procesa PDFs automáticamente' 
                  : 'Necesario para importar extractos PDF'}
              </Text>
            </View>
            <View style={styles.valueContainer}>
              <Text style={[styles.valueText, hasApiKey && { color: Colors.success }]}>
                {hasApiKey ? 'Activo' : 'Configurar'}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Datos */}
        <Text style={styles.sectionTitle}>Datos</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleExportData}
            disabled={isExporting}
          >
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Exportar datos</Text>
              <Text style={styles.settingDescription}>
                Descargar gastos en formato CSV
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.settingRow} onPress={handleRecalculateBalances}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>
                Recalcular saldos
              </Text>
              <Text style={styles.settingDescription}>
                Sincroniza saldos de cuentas con movimientos
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.settingRow} onPress={handleClearData}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: Colors.error }]}>
                Borrar todos los datos
              </Text>
              <Text style={styles.settingDescription}>
                Elimina permanentemente toda la información
              </Text>
            </View>
            <Text style={[styles.chevron, { color: Colors.error }]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Estadísticas */}
        <Text style={styles.sectionTitle}>Estadísticas</Text>
        <View style={styles.card}>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalExpenses}</Text>
              <Text style={styles.statLabel}>Gastos</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalCards}</Text>
              <Text style={styles.statLabel}>Tarjetas</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalAccounts}</Text>
              <Text style={styles.statLabel}>Cuentas</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalBudgets}</Text>
              <Text style={styles.statLabel}>Presupuestos</Text>
            </View>
          </View>
        </View>

        {/* Info de la app */}
        <Text style={styles.sectionTitle}>Acerca de</Text>
        <View style={styles.card}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Versión</Text>
            <Text style={styles.aboutValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Desarrollado con</Text>
            <Text style={styles.aboutValue}>React Native + Expo</Text>
          </View>
        </View>

        <View style={styles.footer} />
      </ScrollView>

      {/* Modal para API Key */}
      <Modal
        visible={showApiKeyModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowApiKeyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Configurar OpenAI</Text>
            <Text style={styles.modalDescription}>
              Ingresa tu API key de OpenAI para procesar extractos PDF automáticamente con GPT-5 Mini.
            </Text>
            <Text style={styles.modalHint}>
              Obtén tu API key en:{'\n'}
              https://platform.openai.com/api-keys
            </Text>
            <TextInput
              style={styles.apiKeyInput}
              placeholder="Tu API key de OpenAI (sk-...)"
              placeholderTextColor={Colors.textTertiary}
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setShowApiKeyModal(false);
                  setApiKeyInput('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveApiKey}
                disabled={isApiKeySaving}
              >
                <Text style={styles.modalSaveText}>
                  {isApiKeySaving ? 'Guardando...' : 'Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    minHeight: 70,
  },
  settingInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  settingLabel: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  valueText: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: '600',
    marginRight: Spacing.xs,
  },
  chevron: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: Spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    padding: Spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FontSize.xxl,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  aboutLabel: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  aboutValue: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  footer: {
    height: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  modalDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    lineHeight: 20,
  },
  modalHint: {
    fontSize: FontSize.xs,
    color: Colors.info,
    backgroundColor: Colors.info + '15',
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  apiKeyInput: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  modalCancelText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalSaveBtn: {
    flex: 2,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  modalSaveText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
