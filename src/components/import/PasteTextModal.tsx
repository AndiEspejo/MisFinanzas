/**
 * Modal para pegar texto de extracto
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Colors, FontSize, Spacing, BorderRadius } from '../../constants/theme';

interface PasteTextModalProps {
  visible: boolean;
  text: string;
  loading: boolean;
  error: string | null;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export const PasteTextModal: React.FC<PasteTextModalProps> = ({
  visible,
  text,
  loading,
  error,
  onChangeText,
  onSubmit,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Pegar extracto</Text>
            <TouchableOpacity onPress={onClose}>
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
            value={text}
            onChangeText={onChangeText}
            textAlignVertical="top"
          />

          {error && (
            <Text style={styles.modalError}>⚠️ {error}</Text>
          )}

          <View style={styles.modalButtons}>
            <TouchableOpacity 
              style={styles.modalCancelBtn}
              onPress={() => {
                onChangeText('');
                onClose();
              }}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.modalSubmitBtn, !text.trim() && styles.modalSubmitDisabled]}
              onPress={onSubmit}
              disabled={loading || !text.trim()}
            >
              {loading ? (
                <ActivityIndicator color={Colors.text} size="small" />
              ) : (
                <Text style={styles.modalSubmitText}>Procesar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.background,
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
    fontSize: FontSize.xl,
    color: Colors.textTertiary,
    padding: Spacing.xs,
  },
  modalInstructions: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
    backgroundColor: Colors.primary + '10',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  pasteInput: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    fontSize: FontSize.sm,
    color: Colors.text,
    height: 200,
    textAlignVertical: 'top',
  },
  modalError: {
    color: Colors.expense,
    fontSize: FontSize.sm,
    marginTop: Spacing.sm,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  modalSubmitBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  modalSubmitDisabled: {
    backgroundColor: Colors.textTertiary,
  },
  modalSubmitText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
});

export default PasteTextModal;
