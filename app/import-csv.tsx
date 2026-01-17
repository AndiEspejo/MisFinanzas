import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Colors, FontSize, Spacing, BorderRadius } from '../src/constants/theme';
import { Card } from '../src/components/ui/Card';
import { 
  parseCSV, 
  analyzeTransactions, 
  ImportedTransaction,
  saveImportedTransactions,
  suggestAccountForSource,
  SaveImportResult,
} from '../src/services/csvImport';
import {
  processWithGemini,
  processTextWithGemini,
  hasGeminiApiKey,
} from '../src/services/geminiService';
import { formatCurrency } from '../src/services/currency';
import { getCategoryById } from '../src/constants/categories';
import { useAccountStore } from '../src/stores/accountStore';
import { SavingsAccount } from '../src/types/finance';

type Step = 'select' | 'preview' | 'analyzing' | 'saving' | 'complete';

export default function ImportCSVScreen() {
  const [step, setStep] = useState<Step>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<ImportedTransaction[]>([]);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  
  // Nuevo: para selección de cuenta y guardado
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [showAccountSelector, setShowAccountSelector] = useState(false);
  const [saveResult, setSaveResult] = useState<SaveImportResult | null>(null);
  const [saveProgress, setSaveProgress] = useState({ current: 0, total: 0 });
  
  // Store de cuentas
  const { savingsAccounts, loadSavingsAccounts } = useAccountStore();

  // Verificar API key y cargar cuentas cada vez que la pantalla gana foco
  useFocusEffect(
    useCallback(() => {
      checkApiKey();
      loadSavingsAccounts();
    }, [])
  );
  
  // Sugerir cuenta automáticamente cuando se detecta el source
  useEffect(() => {
    if (transactions.length > 0 && savingsAccounts.length > 0 && !selectedAccountId) {
      const source = transactions[0]?.source || '';
      const suggested = suggestAccountForSource(
        source,
        savingsAccounts.map(a => ({ id: a.id, name: a.name }))
      );
      if (suggested) {
        setSelectedAccountId(suggested);
      }
    }
  }, [transactions, savingsAccounts]);

  const checkApiKey = async () => {
    const hasKey = await hasGeminiApiKey();
    setHasApiKey(hasKey);
  };

  const handleSelectCSV = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
      });
      
      if (result.canceled || !result.assets?.[0]) {
        setLoading(false);
        return;
      }
      
      const file = result.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri);
      const parsed = parseCSV(content);
      
      if (parsed.length === 0) {
        setError('No se encontraron transacciones válidas en el archivo CSV');
        setLoading(false);
        return;
      }
      
      setTransactions(parsed);
      setStep('preview');
    } catch (err: any) {
      setError(err.message || 'Error al procesar el archivo CSV');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPDF = async () => {
    if (!hasApiKey) {
      Alert.alert(
        'API Key requerida',
        'Para procesar PDFs necesitas configurar tu API key de OpenAI en Ajustes.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Ir a Ajustes', onPress: () => router.push('/settings-screen') },
        ]
      );
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      
      if (result.canceled || !result.assets?.[0]) {
        setLoading(false);
        return;
      }
      
      const file = result.assets[0];
      const mimeType = file.mimeType || 'application/pdf';
      
      const parsed = await processWithGemini(file.uri, mimeType);
      
      if (parsed.length === 0) {
        setError('No se encontraron transacciones en el documento');
        setLoading(false);
        return;
      }
      
      setTransactions(parsed);
      setStep('preview');
    } catch (err: any) {
      setError(err.message || 'Error al procesar el PDF');
    } finally {
      setLoading(false);
    }
  };

  const handlePasteSubmit = async () => {
    if (!pastedText.trim()) {
      Alert.alert('Error', 'Por favor pega el contenido del extracto');
      return;
    }

    setLoading(true);
    setError(null);
    setShowPasteModal(false);

    try {
      // Primero intentar parsear como CSV
      let parsed: ImportedTransaction[] = [];
      
      try {
        parsed = parseCSV(pastedText);
      } catch {
        // Si falla CSV, intentar con Gemini
      }

      // Si no hay resultados o muy pocos, usar Gemini
      if (parsed.length < 2 && hasApiKey) {
        parsed = await processTextWithGemini(pastedText);
      }

      if (parsed.length === 0) {
        setError('No se pudieron extraer transacciones del texto. Verifica el formato.');
        setLoading(false);
        return;
      }
      
      setTransactions(parsed);
      setStep('preview');
      setPastedText('');
    } catch (err: any) {
      setError(err.message || 'Error al procesar el texto');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = () => {
    setStep('analyzing');
    setLoading(true);
    
    setTimeout(() => {
      const result = analyzeTransactions(transactions);
      setLoading(false);
      
      router.push({
        pathname: '/import-analysis',
        params: { data: JSON.stringify(result) },
      });
    }, 300);
  };

  const handleSaveTransactions = async () => {
    if (!selectedAccountId) {
      Alert.alert('Selecciona una cuenta', 'Debes seleccionar la cuenta a la que se asociarán las transacciones.');
      return;
    }

    setStep('saving');
    setLoading(true);
    setSaveProgress({ current: 0, total: transactions.length });

    try {
      const result = await saveImportedTransactions(
        transactions,
        selectedAccountId,
        (current, total) => setSaveProgress({ current, total })
      );

      setSaveResult(result);
      setStep('complete');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Error al guardar transacciones');
      setStep('preview');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    // Reset todo y volver
    setStep('select');
    setTransactions([]);
    setSelectedAccountId(null);
    setSaveResult(null);
    router.back();
  };

  const getSelectedAccount = (): SavingsAccount | undefined => {
    return savingsAccounts.find(a => a.id === selectedAccountId);
  };

  const expenses = transactions.filter(t => t.isExpense);
  const incomes = transactions.filter(t => !t.isExpense);
  const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
  const currency = transactions[0]?.currency || 'COP';
  const source = transactions[0]?.source || 'Desconocido';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Importar Extracto</Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Step: Select File */}
        {step === 'select' && (
          <>
            <Card style={styles.infoCard}>
              <Text style={styles.infoIcon}>📊</Text>
              <Text style={styles.infoTitle}>Analiza tus gastos pasados</Text>
              <Text style={styles.infoText}>
                Importa extractos de tu banco (CSV) o Airtm/Dollar App (PDF) para ver en qué te gastaste el dinero.
              </Text>
            </Card>

            {/* Estado de OpenAI */}
            <Card style={hasApiKey ? {...styles.apiKeyCard, ...styles.apiKeyCardActive} : styles.apiKeyCard}>
              <View style={styles.apiKeyRow}>
                <Text style={styles.apiKeyIcon}>{hasApiKey ? '✅' : '🔑'}</Text>
                <View style={styles.apiKeyInfo}>
                  <Text style={styles.apiKeyTitle}>
                    {hasApiKey ? 'OpenAI configurado' : 'Configura OpenAI'}
                  </Text>
                  <Text style={styles.apiKeySubtitle}>
                    {hasApiKey 
                      ? 'Puedes importar PDFs y texto' 
                      : 'Necesario para PDFs de Airtm'}
                  </Text>
                </View>
                {!hasApiKey && (
                  <TouchableOpacity 
                    style={styles.configButton}
                    onPress={() => router.push('/settings-screen')}
                  >
                    <Text style={styles.configButtonText}>Configurar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Card>

            {error && (
              <Card style={styles.errorCard}>
                <Text style={styles.errorText}>⚠️ {error}</Text>
              </Card>
            )}

            <Text style={styles.sectionLabel}>Selecciona el tipo de archivo:</Text>

            {/* CSV */}
            <TouchableOpacity 
              style={styles.importOption}
              onPress={handleSelectCSV}
              disabled={loading}
            >
              <View style={[styles.importIconBox, { backgroundColor: Colors.primary + '20' }]}>
                <Text style={styles.importIcon}>📄</Text>
              </View>
              <View style={styles.importOptionInfo}>
                <Text style={styles.importOptionTitle}>Archivo CSV</Text>
                <Text style={styles.importOptionSubtitle}>
                  Bancolombia, Davivienda, Nequi, otros bancos
                </Text>
              </View>
              <Text style={styles.importArrow}>›</Text>
            </TouchableOpacity>

            {/* PDF */}
            <TouchableOpacity 
              style={[styles.importOption, !hasApiKey && styles.importOptionDisabled]}
              onPress={handleSelectPDF}
              disabled={loading}
            >
              <View style={[styles.importIconBox, { backgroundColor: Colors.expense + '20' }]}>
                <Text style={styles.importIcon}>📑</Text>
              </View>
              <View style={styles.importOptionInfo}>
                <Text style={[styles.importOptionTitle, !hasApiKey && styles.textDisabled]}>
                  Archivo PDF
                </Text>
                <Text style={styles.importOptionSubtitle}>
                  Airtm, extractos en PDF {!hasApiKey && '(requiere OpenAI)'}
                </Text>
              </View>
              <Text style={styles.importArrow}>›</Text>
            </TouchableOpacity>

            {/* Pegar texto */}
            <TouchableOpacity 
              style={styles.importOption}
              onPress={() => setShowPasteModal(true)}
              disabled={loading}
            >
              <View style={[styles.importIconBox, { backgroundColor: Colors.income + '20' }]}>
                <Text style={styles.importIcon}>📋</Text>
              </View>
              <View style={styles.importOptionInfo}>
                <Text style={styles.importOptionTitle}>Pegar texto</Text>
                <Text style={styles.importOptionSubtitle}>
                  Copia y pega el contenido del extracto
                </Text>
              </View>
              <Text style={styles.importArrow}>›</Text>
            </TouchableOpacity>

            {loading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Procesando...</Text>
              </View>
            )}

            <Card style={styles.helpCard}>
              <Text style={styles.helpTitle}>💡 ¿Cómo obtener el extracto?</Text>
              <Text style={styles.helpText}>
                <Text style={styles.helpBold}>Bancolombia:</Text> Sucursal Virtual → Movimientos → Descargar CSV{'\n'}
                <Text style={styles.helpBold}>Airtm:</Text> Historial → Exportar PDF{'\n'}
                <Text style={styles.helpBold}>Nequi:</Text> Movimientos → Descargar
              </Text>
            </Card>
          </>
        )}

        {/* Step: Preview */}
        {step === 'preview' && (
          <>
            {/* Resumen */}
            <Card style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <Text style={styles.summarySource}>{source}</Text>
                <Text style={styles.summaryCurrency}>{currency}</Text>
              </View>
              <View style={styles.summaryStats}>
                <View style={styles.summaryStat}>
                  <Text style={styles.summaryStatLabel}>Transacciones</Text>
                  <Text style={styles.summaryStatValue}>{transactions.length}</Text>
                </View>
                <View style={styles.summaryStat}>
                  <Text style={styles.summaryStatLabel}>Gastos</Text>
                  <Text style={[styles.summaryStatValue, { color: Colors.expense }]}>
                    {formatCurrency(totalExpenses, currency)}
                  </Text>
                </View>
                <View style={styles.summaryStat}>
                  <Text style={styles.summaryStatLabel}>Ingresos</Text>
                  <Text style={[styles.summaryStatValue, { color: Colors.income }]}>
                    {formatCurrency(totalIncome, currency)}
                  </Text>
                </View>
              </View>
            </Card>

            {/* Lista de transacciones */}
            <Text style={styles.sectionTitle}>
              Vista previa ({expenses.length} gastos)
            </Text>
            
            {expenses.slice(0, 20).map((transaction) => {
              const category = getCategoryById(transaction.suggestedCategoryId);
              const date = new Date(transaction.date);
              
              return (
                <Card key={transaction.id} style={styles.transactionCard}>
                  <View style={styles.transactionRow}>
                    <View style={[styles.categoryBadge, { backgroundColor: category?.color + '20' }]}>
                      <Text style={styles.categoryIcon}>{category?.icon || '📌'}</Text>
                    </View>
                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionDesc} numberOfLines={1}>
                        {transaction.description}
                      </Text>
                      <Text style={styles.transactionDate}>
                        {date.toLocaleDateString('es-CO')} • {category?.name}
                        {transaction.categoryConfidence < 0.5 && ' ⚠️'}
                      </Text>
                    </View>
                    <Text style={styles.transactionAmount}>
                      -{formatCurrency(transaction.amount, currency)}
                    </Text>
                  </View>
                </Card>
              );
            })}

            {expenses.length > 20 && (
              <Text style={styles.moreText}>
                +{expenses.length - 20} transacciones más...
              </Text>
            )}

            {/* Selector de cuenta */}
            <Text style={styles.sectionTitle}>Guardar en cuenta</Text>
            
            <TouchableOpacity 
              style={styles.accountSelector}
              onPress={() => setShowAccountSelector(true)}
            >
              {selectedAccountId ? (
                <View style={styles.selectedAccountRow}>
                  <Text style={styles.accountIcon}>🏦</Text>
                  <View style={styles.accountInfo}>
                    <Text style={styles.accountName}>{getSelectedAccount()?.name}</Text>
                    <Text style={styles.accountSubtitle}>Cuenta seleccionada</Text>
                  </View>
                  <Text style={styles.changeText}>Cambiar</Text>
                </View>
              ) : (
                <View style={styles.selectAccountPrompt}>
                  <Text style={styles.selectAccountIcon}>👆</Text>
                  <Text style={styles.selectAccountText}>Selecciona una cuenta</Text>
                  <Text style={styles.selectAccountArrow}>›</Text>
                </View>
              )}
            </TouchableOpacity>

            {savingsAccounts.length === 0 && (
              <Card style={styles.noAccountsCard}>
                <Text style={styles.noAccountsText}>
                  ⚠️ No tienes cuentas creadas. Ve a Cuentas para crear una.
                </Text>
                <TouchableOpacity 
                  style={styles.goToAccountsBtn}
                  onPress={() => router.push('/(tabs)/accounts')}
                >
                  <Text style={styles.goToAccountsBtnText}>Ir a Cuentas</Text>
                </TouchableOpacity>
              </Card>
            )}

            {/* Botones */}
            <View style={styles.buttonRow}>
              <TouchableOpacity 
                style={styles.secondaryButton}
                onPress={() => {
                  setStep('select');
                  setTransactions([]);
                  setSelectedAccountId(null);
                }}
              >
                <Text style={styles.secondaryButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.secondaryButton}
                onPress={handleAnalyze}
              >
                <Text style={styles.secondaryButtonText}>Solo analizar</Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity 
              style={[
                styles.primaryButton, 
                styles.saveButton,
                !selectedAccountId && styles.primaryButtonDisabled
              ]}
              onPress={handleSaveTransactions}
              disabled={!selectedAccountId}
            >
              <Text style={styles.primaryButtonText}>
                💾 Guardar {transactions.length} transacciones
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* Step: Saving */}
        {step === 'saving' && loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>
              Guardando transacciones...
            </Text>
            <Text style={styles.progressText}>
              {saveProgress.current} de {saveProgress.total}
            </Text>
          </View>
        )}

        {/* Step: Complete */}
        {step === 'complete' && saveResult && (
          <View style={styles.completeContainer}>
            <Text style={styles.completeIcon}>✅</Text>
            <Text style={styles.completeTitle}>¡Importación completada!</Text>
            
            <Card style={styles.resultCard}>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Gastos guardados</Text>
                <Text style={[styles.resultValue, { color: Colors.expense }]}>
                  {saveResult.savedExpenses}
                </Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Ingresos guardados</Text>
                <Text style={[styles.resultValue, { color: Colors.income }]}>
                  {saveResult.savedIncomes}
                </Text>
              </View>
              {saveResult.duplicatesSkipped > 0 && (
                <View style={styles.resultRow}>
                  <Text style={styles.resultLabel}>Duplicados omitidos</Text>
                  <Text style={[styles.resultValue, { color: Colors.textSecondary }]}>
                    {saveResult.duplicatesSkipped}
                  </Text>
                </View>
              )}
            </Card>

            {saveResult.errors.length > 0 && (
              <Card style={styles.errorsCard}>
                <Text style={styles.errorsTitle}>⚠️ Algunos errores:</Text>
                {saveResult.errors.slice(0, 3).map((err, i) => (
                  <Text key={i} style={styles.errorItem}>{err}</Text>
                ))}
              </Card>
            )}

            <Text style={styles.accountSavedText}>
              Guardado en: {getSelectedAccount()?.name}
            </Text>

            <TouchableOpacity 
              style={[styles.primaryButton, styles.finishButton]}
              onPress={handleFinish}
            >
              <Text style={styles.primaryButtonText}>Listo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Step: Analyzing */}
        {step === 'analyzing' && loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Analizando transacciones...</Text>
          </View>
        )}
      </ScrollView>

      {/* Modal para pegar texto */}
      <Modal
        visible={showPasteModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPasteModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pegar extracto</Text>
              <TouchableOpacity onPress={() => setShowPasteModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalInstructions}>
              1. Abre el PDF de Airtm en tu computadora{'\n'}
              2. Selecciona todo el texto (Cmd+A / Ctrl+A){'\n'}
              3. Copia (Cmd+C / Ctrl+C){'\n'}
              4. Pega aquí abajo
            </Text>

            <TextInput
              style={styles.pasteInput}
              multiline
              placeholder="Pega aquí el contenido del extracto..."
              placeholderTextColor={Colors.textTertiary}
              value={pastedText}
              onChangeText={setPastedText}
              textAlignVertical="top"
            />

            {error && (
              <Text style={styles.modalError}>⚠️ {error}</Text>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelBtn}
                onPress={() => {
                  setShowPasteModal(false);
                  setPastedText('');
                  setError(null);
                }}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalSubmitBtn, !pastedText.trim() && styles.modalSubmitDisabled]}
                onPress={handlePasteSubmit}
                disabled={loading || !pastedText.trim()}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.modalSubmitText}>Procesar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal para seleccionar cuenta */}
      <Modal
        visible={showAccountSelector}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAccountSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.accountModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar cuenta</Text>
              <TouchableOpacity onPress={() => setShowAccountSelector(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.accountList}>
              {savingsAccounts.map(account => (
                <TouchableOpacity
                  key={account.id}
                  style={[
                    styles.accountOption,
                    selectedAccountId === account.id && styles.accountOptionSelected
                  ]}
                  onPress={() => {
                    setSelectedAccountId(account.id);
                    setShowAccountSelector(false);
                  }}
                >
                  <Text style={styles.accountOptionIcon}>🏦</Text>
                  <View style={styles.accountOptionInfo}>
                    <Text style={styles.accountOptionName}>{account.name}</Text>
                    <Text style={styles.accountOptionBalance}>
                      {account.balanceCOP > 0 && formatCurrency(account.balanceCOP, 'COP')}
                      {account.balanceCOP > 0 && account.balanceUSD > 0 && ' • '}
                      {account.balanceUSD > 0 && formatCurrency(account.balanceUSD, 'USD')}
                      {!account.balanceCOP && !account.balanceUSD && 'Sin saldo'}
                    </Text>
                  </View>
                  {selectedAccountId === account.id && (
                    <Text style={styles.checkMark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
              
              {savingsAccounts.length === 0 && (
                <View style={styles.emptyAccountList}>
                  <Text style={styles.emptyAccountText}>No tienes cuentas creadas</Text>
                  <TouchableOpacity 
                    style={styles.createAccountBtn}
                    onPress={() => {
                      setShowAccountSelector(false);
                      router.push('/(tabs)/accounts');
                    }}
                  >
                    <Text style={styles.createAccountBtnText}>+ Crear cuenta</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  backButton: {
    padding: Spacing.xs,
  },
  backText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  infoCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  infoIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  infoTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  infoText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  apiKeyCard: {
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  apiKeyCardActive: {
    borderColor: Colors.success,
    backgroundColor: Colors.success + '10',
  },
  apiKeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  apiKeyIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  apiKeyInfo: {
    flex: 1,
  },
  apiKeyTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text,
  },
  apiKeySubtitle: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  configButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  configButtonText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sectionLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  importOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  importOptionDisabled: {
    opacity: 0.6,
  },
  importIconBox: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importIcon: {
    fontSize: 22,
  },
  importOptionInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  importOptionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  importOptionSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  textDisabled: {
    color: Colors.textTertiary,
  },
  importArrow: {
    fontSize: 20,
    color: Colors.textTertiary,
  },
  loadingOverlay: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  helpCard: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.info + '10',
  },
  helpTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  helpText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  helpBold: {
    fontWeight: '600',
    color: Colors.text,
  },
  supportCard: {
    marginTop: Spacing.lg,
  },
  supportTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  platformList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  platformItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  platformIcon: {
    fontSize: 16,
  },
  platformName: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  errorCard: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.expense + '10',
    borderColor: Colors.expense,
    borderWidth: 1,
  },
  errorText: {
    color: Colors.expense,
    fontSize: FontSize.sm,
  },
  selectButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.xl,
    gap: Spacing.sm,
  },
  selectButtonIcon: {
    fontSize: 24,
  },
  selectButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  hint: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.lg,
    lineHeight: 20,
  },
  pasteButton: {
    backgroundColor: Colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pasteButtonIcon: {
    fontSize: 24,
  },
  pasteButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  modalClose: {
    fontSize: 24,
    color: Colors.textSecondary,
    padding: Spacing.xs,
  },
  modalInstructions: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.md,
    backgroundColor: Colors.background,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  pasteInput: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.sm,
    color: Colors.text,
    minHeight: 150,
    maxHeight: 250,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalError: {
    color: Colors.expense,
    fontSize: FontSize.sm,
    marginTop: Spacing.sm,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalSubmitBtn: {
    flex: 2,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  modalSubmitDisabled: {
    opacity: 0.5,
  },
  modalSubmitText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summarySource: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  summaryCurrency: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryStat: {
    alignItems: 'center',
  },
  summaryStatLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  summaryStatValue: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  transactionCard: {
    marginBottom: Spacing.sm,
    padding: Spacing.sm,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryBadge: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIcon: {
    fontSize: 18,
  },
  transactionInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  transactionDesc: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
  },
  transactionDate: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.expense,
  },
  moreText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: Colors.card,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  primaryButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  loadingText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.lg,
  },
  
  // Estilos para selector de cuenta
  accountSelector: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  selectedAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  accountSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  changeText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  selectAccountPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectAccountIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  selectAccountText: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  selectAccountArrow: {
    fontSize: 20,
    color: Colors.textTertiary,
  },
  noAccountsCard: {
    backgroundColor: Colors.warning + '10',
    borderColor: Colors.warning,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  noAccountsText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  goToAccountsBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  goToAccountsBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    flex: 0,
    marginTop: Spacing.md,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  progressText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginTop: Spacing.sm,
  },
  
  // Estilos para pantalla de completado
  completeContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  completeIcon: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  completeTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.lg,
  },
  resultCard: {
    width: '100%',
    marginBottom: Spacing.lg,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  resultLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  resultValue: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  errorsCard: {
    width: '100%',
    backgroundColor: Colors.expense + '10',
    marginBottom: Spacing.lg,
  },
  errorsTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.expense,
    marginBottom: Spacing.sm,
  },
  errorItem: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  accountSavedText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  finishButton: {
    flex: 0,
    paddingHorizontal: Spacing.xxl,
  },
  
  // Estilos para modal de cuentas
  accountModalContent: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    maxHeight: '70%',
  },
  accountList: {
    marginTop: Spacing.sm,
  },
  accountOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  accountOptionSelected: {
    backgroundColor: Colors.primary + '15',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  accountOptionIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  accountOptionInfo: {
    flex: 1,
  },
  accountOptionName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  accountOptionBalance: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  checkMark: {
    fontSize: 20,
    color: Colors.primary,
    fontWeight: '700',
  },
  emptyAccountList: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyAccountText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  createAccountBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  createAccountBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
