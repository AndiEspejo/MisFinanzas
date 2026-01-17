/**
 * Componente para selección de tipo de importación
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, FontSize, Spacing, BorderRadius } from '../../constants/theme';
import { Card } from '../ui/Card';

interface ImportTypeSelectorProps {
  hasApiKey: boolean;
  loading: boolean;
  error: string | null;
  onSelectCSV: () => void;
  onSelectPDF: () => void;
  onPasteText: () => void;
}

export const ImportTypeSelector: React.FC<ImportTypeSelectorProps> = ({
  hasApiKey,
  loading,
  error,
  onSelectCSV,
  onSelectPDF,
  onPasteText,
}) => {
  return (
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
        onPress={onSelectCSV}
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
        onPress={onSelectPDF}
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
        onPress={onPasteText}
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
  );
};

const styles = StyleSheet.create({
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
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  apiKeyCardActive: {
    borderColor: Colors.income,
    backgroundColor: Colors.income + '10',
  },
  apiKeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  apiKeyIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  apiKeyInfo: {
    flex: 1,
  },
  apiKeyTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  apiKeySubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  configButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  configButtonText: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  errorCard: {
    marginTop: Spacing.md,
    backgroundColor: Colors.expense + '15',
    borderColor: Colors.expense,
    borderWidth: 1,
  },
  errorText: {
    color: Colors.expense,
    fontSize: FontSize.sm,
  },
  sectionLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  importOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  importOptionDisabled: {
    opacity: 0.6,
  },
  importIconBox: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importIcon: {
    fontSize: 24,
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
  textDisabled: {
    color: Colors.textTertiary,
  },
  importOptionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  importArrow: {
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
  },
  loadingOverlay: {
    alignItems: 'center',
    padding: Spacing.xl,
    marginTop: Spacing.lg,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  helpCard: {
    marginTop: Spacing.xl,
    backgroundColor: Colors.primary + '10',
  },
  helpTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  helpText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  helpBold: {
    fontWeight: '600',
    color: Colors.text,
  },
});

export default ImportTypeSelector;
