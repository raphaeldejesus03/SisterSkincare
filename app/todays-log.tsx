// File: app/todays-log.tsx
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../convex/_generated/api';
import { colors } from '../constants/theme';

export default function TodaysLog() {
  const { user } = useUser();
  const userId = user?.id ?? '';

  // Convex queries
  const todayEntry = useQuery(api.wellness.getTodayEntry, userId ? { userId } : 'skip');

  // Convex mutations
  const addVeggieEntry = useMutation(api.wellness.addVeggieEntry);
  const editVeggieEntry = useMutation(api.wellness.editVeggieEntry);
  const deleteVeggieEntry = useMutation(api.wellness.deleteVeggieEntry);
  const setWaterIntake = useMutation(api.wellness.setWaterIntake);
  const setSleepHours = useMutation(api.wellness.setSleepHours);

  // Derived state
  const waterIntake = todayEntry?.waterIntake ?? 0;
  const sleepHours = todayEntry?.sleepHours ?? 0;
  const waterGoal = todayEntry?.waterGoal ?? 8;
  const sleepGoal = todayEntry?.sleepGoal ?? 8;
  const veggiesList = todayEntry?.veggiesList ?? [];

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEditValueModal, setShowEditValueModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [editingType, setEditingType] = useState<'water' | 'sleep' | null>(null);

  const handleAddEntry = async () => {
    if (inputValue.trim() && userId) {
      await addVeggieEntry({ userId, veggieNote: inputValue.trim() });
      setInputValue('');
      setShowAddModal(false);
    }
  };

  const handleEditEntry = async () => {
    if (inputValue.trim() && userId && editingIndex !== null) {
      await editVeggieEntry({ userId, index: editingIndex, newValue: inputValue.trim() });
      setInputValue('');
      setEditingIndex(null);
      setShowEditModal(false);
    }
  };

  const handleDeleteEntry = (index: number) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (userId) {
              await deleteVeggieEntry({ userId, index });
            }
          },
        },
      ]
    );
  };

  const openEditModal = (index: number, currentValue: string) => {
    setEditingIndex(index);
    setInputValue(currentValue);
    setShowEditModal(true);
  };

  const handleEditValue = async () => {
    const value = parseInt(inputValue, 10);
    if (!isNaN(value) && value >= 0 && userId && editingType) {
      if (editingType === 'water') {
        await setWaterIntake({ userId, value });
      } else if (editingType === 'sleep') {
        await setSleepHours({ userId, value });
      }
      setInputValue('');
      setEditingType(null);
      setShowEditValueModal(false);
    }
  };

  const openEditValueModal = (type: 'water' | 'sleep') => {
    setEditingType(type);
    setInputValue(type === 'water' ? waterIntake.toString() : sleepHours.toString());
    setShowEditValueModal(true);
  };

  const formatDate = () => {
    const today = new Date();
    return today.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.secondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Today's Log</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Date */}
        <Text style={styles.dateText}>{formatDate()}</Text>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => openEditValueModal('water')}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="water" size={28} color={colors.accent1} />
            </View>
            <Text style={styles.statValue}>{waterIntake}/{waterGoal}</Text>
            <Text style={styles.statLabel}>Glasses of Water</Text>
            <Ionicons name="pencil" size={14} color={colors.textLight} style={styles.editIcon} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => openEditValueModal('sleep')}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="moon" size={28} color={colors.accent3} />
            </View>
            <Text style={styles.statValue}>{sleepHours}/{sleepGoal}</Text>
            <Text style={styles.statLabel}>Hours of Sleep</Text>
            <Ionicons name="pencil" size={14} color={colors.textLight} style={styles.editIcon} />
          </TouchableOpacity>
        </View>

        {/* Veggies & Fruits Log */}
        <View style={styles.logSection}>
          <View style={styles.logHeader}>
            <View style={styles.logTitleContainer}>
              <Ionicons name="nutrition" size={24} color={colors.accent2} />
              <Text style={styles.logTitle}>Veggies & Fruits</Text>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => {
                setInputValue('');
                setShowAddModal(true);
              }}
            >
              <Ionicons name="add" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>

          {veggiesList.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="leaf-outline" size={48} color={colors.textLight} />
              <Text style={styles.emptyStateText}>No entries yet</Text>
              <Text style={styles.emptyStateSubtext}>Tap + to add your first veggie or fruit</Text>
            </View>
          ) : (
            <View style={styles.entriesList}>
              {veggiesList.map((item, index) => (
                <View key={index} style={styles.entryItem}>
                  <View style={styles.entryContent}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent2} />
                    <Text style={styles.entryText}>{item}</Text>
                  </View>
                  <View style={styles.entryActions}>
                    <TouchableOpacity
                      onPress={() => openEditModal(index, item)}
                      style={styles.actionButton}
                    >
                      <Ionicons name="pencil" size={18} color={colors.accent1} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteEntry(index)}
                      style={styles.actionButton}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Entry Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Veggie/Fruit</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g., Apple, Spinach salad..."
              placeholderTextColor={colors.textLight}
              value={inputValue}
              onChangeText={setInputValue}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setInputValue('');
                  setShowAddModal(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleAddEntry}
              >
                <Text style={styles.saveButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Entry Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Entry</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter new value..."
              placeholderTextColor={colors.textLight}
              value={inputValue}
              onChangeText={setInputValue}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setInputValue('');
                  setEditingIndex(null);
                  setShowEditModal(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleEditEntry}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Value Modal (Water/Sleep) */}
      <Modal
        visible={showEditValueModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditValueModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Edit {editingType === 'water' ? 'Water Intake' : 'Sleep Hours'}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter value..."
              placeholderTextColor={colors.textLight}
              value={inputValue}
              onChangeText={setInputValue}
              keyboardType="number-pad"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setInputValue('');
                  setEditingType(null);
                  setShowEditValueModal(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleEditValue}
              >
                <Text style={styles.saveButtonText}>Save</Text>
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
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  dateText: {
    fontSize: 16,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 4,
  },
  editIcon: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  logSection: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  logTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textLight,
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: 4,
  },
  entriesList: {
    gap: 8,
  },
  entryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
  },
  entryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  entryText: {
    fontSize: 16,
    color: colors.text,
    flex: 1,
  },
  entryActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.secondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.background,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textLight,
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
  },
});
