import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import type { LocalFinancialLog } from '@/src/database/types';
import { useHybridAuth } from '@/src/hooks/useHybridAuth';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { createFinancialLog, getFinancialLogs } from '@/src/services/localTrackerService';

type Transaction = {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  note: string;
  date: string;
  timestamp: number;
};

const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Business', 'Gift', 'Investment', 'Other'];

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  summaryLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  addButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
    marginTop: 12,
  },
  transactionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionContent: {
    flex: 1,
  },
  transactionCategory: {
    fontSize: 16,
    fontWeight: '600',
  },
  transactionNote: {
    fontSize: 13,
    opacity: 0.7,
    marginTop: 2,
  },
  transactionDate: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
  },
  modalHeader: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default function FinancialLogsScreen() {
  const colorScheme = useColorScheme();
  const { user, isOffline } = useHybridAuth();
  const userId = user?.id;
  const { syncStatus, triggerSync, pullFromCloud } = useOfflineSync();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#F5F5F5' : '#1A1A1A';
  const bgColor = isDark ? '#0E0F12' : '#F6F7FB';
  const cardColor = isDark ? '#16181E' : '#FFFFFF';
  const borderColor = isDark ? '#262A33' : '#E3E6EF';
  const accentColor = isDark ? '#3B82F6' : '#2563EB';
  const incomeColor = isDark ? '#10B981' : '#059669';
  const expenseColor = isDark ? '#EF4444' : '#DC2626';

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [transactionType, setTransactionType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const mapLocalRecordToTransaction = (record: LocalFinancialLog): Transaction => {
    return {
      id: record.id,
      type: record.transaction_type as 'income' | 'expense',
      amount: record.amount,
      category: record.category,
      note: record.note,
      timestamp: record.timestamp,
      date: formatDate(record.timestamp),
    };
  };

  const loadTransactions = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const logs = await getFinancialLogs(userId);
      setTransactions(logs.map(mapLocalRecordToTransaction));
    } catch {
      Alert.alert('Connection error', 'Could not load financial logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadTransactions();
  }, [userId]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await pullFromCloud();
      await loadTransactions();
    } finally {
      setIsRefreshing(false);
    }
  };

  const addTransaction = async () => {
    if (!userId || !amount || !category) {
      Alert.alert('Error', 'Please fill in amount and category');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setIsSaving(true);
    try {
      const newLog = await createFinancialLog({
        user_id: userId,
        transaction_type: transactionType,
        amount: parsedAmount,
        category,
        note: note.trim(),
      });
      const newTransaction = mapLocalRecordToTransaction(newLog);
      setTransactions((prev) => [newTransaction, ...prev]);
      triggerSync();

      setModalVisible(false);
      setAmount('');
      setCategory('');
      setNote('');
      setTransactionType('expense');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      Alert.alert('Save failed', `Could not save financial log.\n${message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View style={[styles.transactionCard, { backgroundColor: cardColor, borderColor }]}>
      <View
        style={[
          styles.transactionIcon,
          {
            backgroundColor: item.type === 'income' ? incomeColor : expenseColor,
          },
        ]}
      >
        <Ionicons
          name={item.type === 'income' ? 'arrow-down' : 'arrow-up'}
          size={20}
          color="#FFFFFF"
        />
      </View>
      <View style={styles.transactionContent}>
        <Text style={[styles.transactionCategory, { color: textColor }]}>{item.category}</Text>
        {item.note ? (
          <Text style={[styles.transactionNote, { color: textColor }]}>{item.note}</Text>
        ) : null}
        <Text style={[styles.transactionDate, { color: textColor }]}>{item.date}</Text>
      </View>
      <Text
        style={[
          styles.transactionAmount,
          {
            color: item.type === 'income' ? incomeColor : expenseColor,
          },
        ]}
      >
        {item.type === 'income' ? '+' : '-'}₹{item.amount.toFixed(2)}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      {isOffline && (
        <View style={{ backgroundColor: '#F59E0B', paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Ionicons name="cloud-offline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Offline Mode - Data saved locally</Text>
        </View>
      )}
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <Text style={[styles.headerTitle, { color: textColor }]}>Financial Logs</Text>
      </View>

      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.summaryLabel, { color: textColor }]}>Income</Text>
          <Text style={[styles.summaryAmount, { color: incomeColor }]}>
            ₹{totalIncome.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.summaryLabel, { color: textColor }]}>Expense</Text>
          <Text style={[styles.summaryAmount, { color: expenseColor }]}>
            ₹{totalExpense.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.summaryLabel, { color: textColor }]}>Balance</Text>
          <Text style={[styles.summaryAmount, { color: balance >= 0 ? incomeColor : expenseColor }]}>
            ₹{balance.toFixed(2)}
          </Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="sync-outline" size={48} color={textColor} opacity={0.4} />
          <Text style={[styles.emptyText, { color: textColor }]}>Loading financial logs...</Text>
        </View>
      ) : transactions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cash-outline" size={64} color={textColor} opacity={0.3} />
          <Text style={[styles.emptyText, { color: textColor }]}>No transactions yet</Text>
        </View>
      ) : (
        <FlatList
          data={transactions}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                void handleRefresh();
              }}
              tintColor={accentColor}
            />
          }
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
        />
      )}

      <Pressable
        style={[styles.addButton, { backgroundColor: accentColor }]}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalHeader, { color: textColor }]}>New Transaction</Text>
            
            <View style={styles.typeSelector}>
              <Pressable
                style={[
                  styles.typeButton,
                  {
                    borderColor: transactionType === 'expense' ? expenseColor : borderColor,
                    backgroundColor: transactionType === 'expense' ? expenseColor : 'transparent',
                  },
                ]}
                onPress={() => setTransactionType('expense')}
              >
                <Text
                  style={[
                    styles.typeButtonText,
                    { color: transactionType === 'expense' ? '#FFFFFF' : textColor },
                  ]}
                >
                  Expense
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.typeButton,
                  {
                    borderColor: transactionType === 'income' ? incomeColor : borderColor,
                    backgroundColor: transactionType === 'income' ? incomeColor : 'transparent',
                  },
                ]}
                onPress={() => setTransactionType('income')}
              >
                <Text
                  style={[
                    styles.typeButtonText,
                    { color: transactionType === 'income' ? '#FFFFFF' : textColor },
                  ]}
                >
                  Income
                </Text>
              </Pressable>
            </View>

            <TextInput
              style={[styles.input, { color: textColor, borderColor }]}
              placeholder="Amount"
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />

            <View style={styles.categoryGrid}>
              {(transactionType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((cat) => (
                <Pressable
                  key={cat}
                  style={[
                    styles.categoryChip,
                    {
                      borderColor: category === cat ? accentColor : borderColor,
                      backgroundColor: category === cat ? accentColor : 'transparent',
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      { color: category === cat ? '#FFFFFF' : textColor },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              style={[styles.input, { color: textColor, borderColor }]}
              placeholder="Note (optional)"
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              value={note}
              onChangeText={setNote}
            />

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: borderColor }]}
                onPress={() => {
                  setModalVisible(false);
                  setAmount('');
                  setCategory('');
                  setNote('');
                }}
              >
                <Text style={[styles.modalButtonText, { color: textColor }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: accentColor }]}
                onPress={() => {
                  void addTransaction();
                }}
              >
                <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>
                  {isSaving ? 'Saving...' : 'Add'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
