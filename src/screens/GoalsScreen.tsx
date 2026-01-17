import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useSavingsGoalStore } from '../stores/savingsGoalStore';
import { SavingsGoal, Currency, GoalStatus, CreateSavingsGoal } from '../types/finance';
import DatePicker from '../components/DatePicker';

const { width } = Dimensions.get('window');

const GOAL_ICONS = ['🏠', '🚗', '✈️', '💻', '📱', '🎓', '💍', '🏥', '🎁', '💰', '🏖️', '🎯'];
const GOAL_COLORS = ['#6C63FF', '#00D9A5', '#FF6B6B', '#4ECDC4', '#FFD93D', '#FF8C00', '#E91E63', '#9C27B0'];

const formatCurrency = (amount: number, currency: Currency): string => {
  if (currency === 'COP') {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export default function GoalsScreen() {
  const { goals, isLoading, loadGoals, addGoal, deleteGoal, addToGoal, updateGoal } = useSavingsGoalStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<GoalStatus | 'all'>('all');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('COP');
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [selectedIcon, setSelectedIcon] = useState(GOAL_ICONS[0]);
  const [selectedColor, setSelectedColor] = useState(GOAL_COLORS[0]);
  const [contributeAmount, setContributeAmount] = useState('');

  useEffect(() => {
    loadGoals(filter === 'all' ? undefined : filter);
  }, [filter]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadGoals(filter === 'all' ? undefined : filter);
    setRefreshing(false);
  }, [filter]);

  const resetForm = () => {
    setName('');
    setTargetAmount('');
    setCurrency('COP');
    setDeadline(null);
    setSelectedIcon(GOAL_ICONS[0]);
    setSelectedColor(GOAL_COLORS[0]);
  };

  const handleAddGoal = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Ingresa un nombre para la meta');
      return;
    }
    if (!targetAmount || parseFloat(targetAmount) <= 0) {
      Alert.alert('Error', 'Ingresa un monto objetivo válido');
      return;
    }

    try {
      const goalData: CreateSavingsGoal = {
        name: name.trim(),
        targetAmount: parseFloat(targetAmount),
        currency,
        deadline: deadline ? deadline.toISOString() : null,
        icon: selectedIcon,
        color: selectedColor,
      };
      await addGoal(goalData);
      setShowAddModal(false);
      resetForm();
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear la meta');
    }
  };

  const handleContribute = async () => {
    if (!selectedGoal || !contributeAmount || parseFloat(contributeAmount) <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }

    try {
      await addToGoal(selectedGoal.id, parseFloat(contributeAmount));
      setShowContributeModal(false);
      setContributeAmount('');
      setSelectedGoal(null);
    } catch (error) {
      Alert.alert('Error', 'No se pudo agregar el aporte');
    }
  };

  const handleDeleteGoal = (goal: SavingsGoal) => {
    Alert.alert(
      'Eliminar Meta',
      `¿Estás seguro de eliminar "${goal.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGoal(goal.id);
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar la meta');
            }
          },
        },
      ]
    );
  };

  const handleToggleStatus = async (goal: SavingsGoal) => {
    const newStatus: GoalStatus = goal.status === 'paused' ? 'active' : 'paused';
    try {
      await updateGoal(goal.id, { status: newStatus });
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el estado');
    }
  };

  const getProgress = (goal: SavingsGoal) => {
    return Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
  };

  const filteredGoals = filter === 'all' ? goals : goals.filter(g => g.status === filter);

  const renderGoalCard = (goal: SavingsGoal) => {
    const progress = getProgress(goal);
    const isCompleted = goal.status === 'completed';
    const isPaused = goal.status === 'paused';

    return (
      <View key={goal.id} style={[styles.goalCard, isPaused && styles.pausedCard]}>
        <View style={styles.goalHeader}>
          <View style={[styles.iconContainer, { backgroundColor: goal.color + '20' }]}>
            <Text style={styles.goalIcon}>{goal.icon}</Text>
          </View>
          <View style={styles.goalInfo}>
            <Text style={styles.goalName}>{goal.name}</Text>
            {goal.deadline && (
              <Text style={styles.goalDeadline}>
                Meta: {format(new Date(goal.deadline), "d 'de' MMMM, yyyy", { locale: es })}
              </Text>
            )}
          </View>
          <View style={styles.goalActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleToggleStatus(goal)}
            >
              <Text style={{ fontSize: 18 }}>{isPaused ? '▶️' : '⏸️'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDeleteGoal(goal)}
            >
              <Text style={{ fontSize: 18 }}>🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.amountSection}>
          <Text style={styles.currentAmount}>
            {formatCurrency(goal.currentAmount, goal.currency)}
          </Text>
          <Text style={styles.targetAmount}>
            de {formatCurrency(goal.targetAmount, goal.currency)}
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progress}%`,
                  backgroundColor: isCompleted ? '#00D9A5' : goal.color,
                },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: goal.color }]}>
            {progress.toFixed(0)}%
          </Text>
        </View>

        {isCompleted ? (
          <View style={styles.completedBadge}>
            <Text style={{ fontSize: 20 }}>✅</Text>
            <Text style={styles.completedText}>¡Meta completada!</Text>
          </View>
        ) : !isPaused ? (
          <TouchableOpacity
            style={[styles.contributeButton, { backgroundColor: goal.color }]}
            onPress={() => {
              setSelectedGoal(goal);
              setShowContributeModal(true);
            }}
          >
            <Text style={{ fontSize: 20, color: '#fff' }}>+</Text>
            <Text style={styles.contributeButtonText}>Aportar</Text>
          </TouchableOpacity>
        ) : null}

        {isPaused && (
          <View style={styles.pausedBadge}>
            <Text style={{ fontSize: 20 }}>⏸️</Text>
            <Text style={styles.pausedText}>Meta pausada</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Metas de Ahorro</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Text style={{ fontSize: 24, color: '#fff', fontWeight: 'bold' }}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Filter tabs */}
      <View style={styles.filterContainer}>
        {(['all', 'active', 'completed', 'paused'] as const).map((status) => (
          <TouchableOpacity
            key={status}
            style={[styles.filterTab, filter === status && styles.filterTabActive]}
            onPress={() => setFilter(status)}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === status && styles.filterTabTextActive,
              ]}
            >
              {status === 'all' ? 'Todas' : status === 'active' ? 'Activas' : status === 'completed' ? 'Completadas' : 'Pausadas'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6C63FF" />
        }
      >
        {filteredGoals.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={styles.emptyTitle}>No hay metas</Text>
            <Text style={styles.emptySubtitle}>
              Crea tu primera meta de ahorro para empezar a ahorrar
            </Text>
          </View>
        ) : (
          filteredGoals.map(renderGoalCard)
        )}
      </ScrollView>

      {/* Add Goal Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Meta</Text>
              <TouchableOpacity onPress={() => {
                setShowAddModal(false);
                resetForm();
              }}>
                <Text style={{ fontSize: 24, color: '#fff' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Nombre</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ej: Viaje a Europa"
                placeholderTextColor="#666"
              />

              <Text style={styles.inputLabel}>Monto Objetivo</Text>
              <TextInput
                style={styles.input}
                value={targetAmount}
                onChangeText={setTargetAmount}
                placeholder="0"
                placeholderTextColor="#666"
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Moneda</Text>
              <View style={styles.currencyContainer}>
                {(['COP', 'USD'] as Currency[]).map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.currencyButton,
                      currency === c && styles.currencyButtonActive,
                    ]}
                    onPress={() => setCurrency(c)}
                  >
                    <Text
                      style={[
                        styles.currencyButtonText,
                        currency === c && styles.currencyButtonTextActive,
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Fecha Límite (Opcional)</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={{ fontSize: 20 }}>📅</Text>
                <Text style={styles.dateButtonText}>
                  {deadline
                    ? format(deadline, "d 'de' MMMM, yyyy", { locale: es })
                    : 'Seleccionar fecha'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.inputLabel}>Icono</Text>
              <View style={styles.iconGrid}>
                {GOAL_ICONS.map((icon) => (
                  <TouchableOpacity
                    key={icon}
                    style={[
                      styles.iconOption,
                      selectedIcon === icon && styles.iconOptionSelected,
                    ]}
                    onPress={() => setSelectedIcon(icon)}
                  >
                    <Text style={styles.iconOptionText}>{icon}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Color</Text>
              <View style={styles.colorGrid}>
                {GOAL_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color },
                      selectedColor === color && styles.colorOptionSelected,
                    ]}
                    onPress={() => setSelectedColor(color)}
                  >
                    {selectedColor === color && (
                      <Text style={{ fontSize: 20, color: '#fff' }}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleAddGoal}
            >
              <Text style={styles.saveButtonText}>Crear Meta</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Contribute Modal */}
      <Modal visible={showContributeModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.contributeModalContent]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Agregar Aporte</Text>
              <TouchableOpacity onPress={() => {
                setShowContributeModal(false);
                setContributeAmount('');
                setSelectedGoal(null);
              }}>
                <Text style={{ fontSize: 24, color: '#fff' }}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedGoal && (
              <>
                <View style={styles.contributeGoalInfo}>
                  <Text style={styles.contributeGoalIcon}>{selectedGoal.icon}</Text>
                  <Text style={styles.contributeGoalName}>{selectedGoal.name}</Text>
                  <Text style={styles.contributeGoalProgress}>
                    {formatCurrency(selectedGoal.currentAmount, selectedGoal.currency)} de{' '}
                    {formatCurrency(selectedGoal.targetAmount, selectedGoal.currency)}
                  </Text>
                </View>

                <Text style={styles.inputLabel}>Monto a aportar ({selectedGoal.currency})</Text>
                <TextInput
                  style={styles.input}
                  value={contributeAmount}
                  onChangeText={setContributeAmount}
                  placeholder="0"
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                  autoFocus
                />

                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: selectedGoal.color }]}
                  onPress={handleContribute}
                >
                  <Text style={styles.saveButtonText}>Agregar Aporte</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Date Picker */}
      <DatePicker
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={(date) => setDeadline(date)}
        selectedDate={deadline || new Date()}
        minDate={new Date()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D0D',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  addButton: {
    backgroundColor: '#6C63FF',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1A1A1A',
  },
  filterTabActive: {
    backgroundColor: '#6C63FF',
  },
  filterTabText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  goalCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  pausedCard: {
    opacity: 0.7,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalIcon: {
    fontSize: 24,
  },
  goalInfo: {
    flex: 1,
    marginLeft: 12,
  },
  goalName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  goalDeadline: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  goalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  amountSection: {
    marginBottom: 12,
  },
  currentAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  targetAmount: {
    fontSize: 14,
    color: '#888',
    marginTop: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    width: 45,
    textAlign: 'right',
  },
  contributeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
    gap: 8,
  },
  contributeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    marginTop: 16,
  },
  completedText: {
    color: '#00D9A5',
    fontSize: 16,
    fontWeight: '600',
  },
  pausedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    marginTop: 16,
  },
  pausedText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1A1A1A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  contributeModalContent: {
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalScroll: {
    paddingHorizontal: 20,
    maxHeight: 400,
  },
  inputLabel: {
    fontSize: 14,
    color: '#888',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0D0D0D',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
  },
  currencyContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  currencyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0D0D0D',
    alignItems: 'center',
  },
  currencyButtonActive: {
    backgroundColor: '#6C63FF',
  },
  currencyButtonText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
  },
  currencyButtonTextActive: {
    color: '#fff',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D0D0D',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  dateButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconOption: {
    width: (width - 80) / 6,
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#0D0D0D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconOptionSelected: {
    backgroundColor: '#6C63FF',
  },
  iconOptionText: {
    fontSize: 24,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#fff',
  },
  saveButton: {
    backgroundColor: '#6C63FF',
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  contributeGoalInfo: {
    alignItems: 'center',
    padding: 20,
  },
  contributeGoalIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  contributeGoalName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  contributeGoalProgress: {
    fontSize: 14,
    color: '#888',
  },
});
