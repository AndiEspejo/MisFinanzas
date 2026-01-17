import * as SQLite from 'expo-sqlite';
import {
  Expense,
  CreditCard,
  SavingsAccount,
  MonthlyBudget,
  ExchangeRate,
  Income,
  SavingsGoal,
  GoalStatus,
  CreateExpense,
  CreateCreditCard,
  CreateSavingsAccount,
  CreateMonthlyBudget,
  CreateIncome,
  CreateSavingsGoal,
  ExpenseFilters,
} from '../types/finance';
import {
  ExpenseRow,
  IncomeRow,
  IdRow,
  SQLParam,
  SQLParams,
} from '../types/database';

const DATABASE_NAME = 'misfinanzas.db';

let db: SQLite.SQLiteDatabase | null = null;

// Generar UUID simple
const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Timestamp actual en ISO
const now = (): string => new Date().toISOString();

// Inicializar base de datos
export const initDatabase = async (): Promise<void> => {
  db = await SQLite.openDatabaseAsync(DATABASE_NAME);

  // Crear tablas
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL,
      categoryId TEXT NOT NULL,
      description TEXT,
      paymentSourceType TEXT NOT NULL,
      paymentSourceId TEXT NOT NULL,
      date TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS credit_cards (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      lastFourDigits TEXT NOT NULL,
      color TEXT NOT NULL,
      creditLimit INTEGER NOT NULL,
      currentBalance INTEGER NOT NULL,
      currency TEXT NOT NULL,
      cutOffDay INTEGER NOT NULL,
      paymentDueDay INTEGER NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS savings_accounts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      balanceCOP INTEGER NOT NULL DEFAULT 0,
      balanceUSD INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS monthly_budgets (
      id TEXT PRIMARY KEY NOT NULL,
      categoryId TEXT NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      budgetAmount INTEGER NOT NULL,
      currency TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(categoryId, month, year)
    );

    CREATE TABLE IF NOT EXISTS exchange_rates (
      id TEXT PRIMARY KEY NOT NULL,
      fromCurrency TEXT NOT NULL,
      toCurrency TEXT NOT NULL,
      rate REAL NOT NULL,
      fetchedAt TEXT NOT NULL,
      validUntil TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS incomes (
      id TEXT PRIMARY KEY NOT NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      savingsAccountId TEXT NOT NULL,
      date TEXT NOT NULL,
      isRecurring INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      targetAmount INTEGER NOT NULL,
      currentAmount INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL,
      deadline TEXT,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(categoryId);
    CREATE INDEX IF NOT EXISTS idx_expenses_payment ON expenses(paymentSourceType, paymentSourceId);
    CREATE INDEX IF NOT EXISTS idx_budgets_period ON monthly_budgets(month, year);
    CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date);
  `);
};

// ==================== EXPENSES ====================

export const createExpense = async (expense: CreateExpense): Promise<Expense> => {
  if (!db) throw new Error('Database not initialized');

  const id = generateId();
  const timestamp = now();
  const newExpense: Expense = {
    ...expense,
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await db.runAsync(
    `INSERT INTO expenses (id, amount, currency, categoryId, description, paymentSourceType, paymentSourceId, date, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newExpense.id,
      newExpense.amount,
      newExpense.currency,
      newExpense.categoryId,
      newExpense.description,
      newExpense.paymentSource.type,
      newExpense.paymentSource.id,
      newExpense.date,
      newExpense.createdAt,
      newExpense.updatedAt,
    ]
  );

  return newExpense;
};

export const getExpenses = async (filters?: ExpenseFilters): Promise<Expense[]> => {
  if (!db) throw new Error('Database not initialized');

  let query = 'SELECT * FROM expenses WHERE 1=1';
  const params: SQLParams = [];

  if (filters?.categoryId) {
    query += ' AND categoryId = ?';
    params.push(filters.categoryId);
  }
  if (filters?.paymentSourceType) {
    query += ' AND paymentSourceType = ?';
    params.push(filters.paymentSourceType);
  }
  if (filters?.paymentSourceId) {
    query += ' AND paymentSourceId = ?';
    params.push(filters.paymentSourceId);
  }
  if (filters?.currency) {
    query += ' AND currency = ?';
    params.push(filters.currency);
  }
  if (filters?.startDate) {
    query += ' AND date >= ?';
    params.push(filters.startDate);
  }
  if (filters?.endDate) {
    query += ' AND date <= ?';
    params.push(filters.endDate);
  }
  if (filters?.minAmount !== undefined) {
    query += ' AND amount >= ?';
    params.push(filters.minAmount);
  }
  if (filters?.maxAmount !== undefined) {
    query += ' AND amount <= ?';
    params.push(filters.maxAmount);
  }

  query += ' ORDER BY date DESC';

  const rows = await db.getAllAsync<ExpenseRow>(query, params);
  return rows.map((row) => ({
    id: row.id,
    amount: row.amount,
    currency: row.currency as 'COP' | 'USD',
    categoryId: row.categoryId,
    description: row.description ?? '',
    date: row.date,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    paymentSource: {
      type: row.paymentSourceType as 'credit_card' | 'savings',
      id: row.paymentSourceId,
    },
  }));
};

export const getExpenseById = async (id: string): Promise<Expense | null> => {
  if (!db) throw new Error('Database not initialized');

  const row = await db.getFirstAsync<ExpenseRow>('SELECT * FROM expenses WHERE id = ?', [id]);
  if (!row) return null;

  return {
    id: row.id,
    amount: row.amount,
    currency: row.currency as 'COP' | 'USD',
    categoryId: row.categoryId,
    description: row.description ?? '',
    date: row.date,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    paymentSource: {
      type: row.paymentSourceType as 'credit_card' | 'savings',
      id: row.paymentSourceId,
    },
  };
};

export const updateExpense = async (id: string, updates: Partial<CreateExpense>): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  const fields: string[] = ['updatedAt = ?'];
  const params: SQLParams = [now()];

  if (updates.amount !== undefined) {
    fields.push('amount = ?');
    params.push(updates.amount);
  }
  if (updates.currency) {
    fields.push('currency = ?');
    params.push(updates.currency);
  }
  if (updates.categoryId) {
    fields.push('categoryId = ?');
    params.push(updates.categoryId);
  }
  if (updates.description !== undefined) {
    fields.push('description = ?');
    params.push(updates.description);
  }
  if (updates.paymentSource) {
    fields.push('paymentSourceType = ?', 'paymentSourceId = ?');
    params.push(updates.paymentSource.type, updates.paymentSource.id);
  }
  if (updates.date) {
    fields.push('date = ?');
    params.push(updates.date);
  }

  params.push(id);
  await db.runAsync(`UPDATE expenses SET ${fields.join(', ')} WHERE id = ?`, params);
};

export const deleteExpense = async (id: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
};

// ==================== CREDIT CARDS ====================

export const createCreditCard = async (card: CreateCreditCard): Promise<CreditCard> => {
  if (!db) throw new Error('Database not initialized');

  const id = generateId();
  const timestamp = now();
  const newCard: CreditCard = {
    ...card,
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await db.runAsync(
    `INSERT INTO credit_cards (id, name, lastFourDigits, color, creditLimit, currentBalance, currency, cutOffDay, paymentDueDay, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newCard.id,
      newCard.name,
      newCard.lastFourDigits,
      newCard.color,
      newCard.creditLimit,
      newCard.currentBalance,
      newCard.currency,
      newCard.cutOffDay,
      newCard.paymentDueDay,
      newCard.createdAt,
      newCard.updatedAt,
    ]
  );

  return newCard;
};

export const getCreditCards = async (): Promise<CreditCard[]> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getAllAsync('SELECT * FROM credit_cards ORDER BY name') as CreditCard[];
};

export const getCreditCardById = async (id: string): Promise<CreditCard | null> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getFirstAsync('SELECT * FROM credit_cards WHERE id = ?', [id]) as CreditCard | null;
};

export const updateCreditCard = async (id: string, updates: Partial<CreateCreditCard>): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  const fields: string[] = ['updatedAt = ?'];
  const params: SQLParams = [now()];

  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined) {
      fields.push(`${key} = ?`);
      params.push(value);
    }
  });

  params.push(id);
  await db.runAsync(`UPDATE credit_cards SET ${fields.join(', ')} WHERE id = ?`, params);
};

export const updateCreditCardBalance = async (id: string, newBalance: number): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync(
    'UPDATE credit_cards SET currentBalance = ?, updatedAt = ? WHERE id = ?',
    [newBalance, now(), id]
  );
};

export const deleteCreditCard = async (id: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync('DELETE FROM credit_cards WHERE id = ?', [id]);
};

// ==================== SAVINGS ACCOUNT ====================

export const createSavingsAccount = async (account: CreateSavingsAccount): Promise<SavingsAccount> => {
  if (!db) throw new Error('Database not initialized');

  const id = generateId();
  const timestamp = now();
  const newAccount: SavingsAccount = {
    ...account,
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await db.runAsync(
    `INSERT INTO savings_accounts (id, name, balanceCOP, balanceUSD, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [newAccount.id, newAccount.name, newAccount.balanceCOP, newAccount.balanceUSD, newAccount.createdAt, newAccount.updatedAt]
  );

  return newAccount;
};

export const getSavingsAccounts = async (): Promise<SavingsAccount[]> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getAllAsync('SELECT * FROM savings_accounts ORDER BY name') as SavingsAccount[];
};

export const getSavingsAccountById = async (id: string): Promise<SavingsAccount | null> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getFirstAsync('SELECT * FROM savings_accounts WHERE id = ?', [id]) as SavingsAccount | null;
};

export const updateSavingsBalance = async (
  id: string,
  balanceCOP?: number,
  balanceUSD?: number
): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  const fields: string[] = ['updatedAt = ?'];
  const params: SQLParams = [now()];

  if (balanceCOP !== undefined) {
    fields.push('balanceCOP = ?');
    params.push(balanceCOP);
  }
  if (balanceUSD !== undefined) {
    fields.push('balanceUSD = ?');
    params.push(balanceUSD);
  }

  params.push(id);
  await db.runAsync(`UPDATE savings_accounts SET ${fields.join(', ')} WHERE id = ?`, params);
};

export const deleteSavingsAccount = async (id: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync('DELETE FROM savings_accounts WHERE id = ?', [id]);
};

// ==================== MONTHLY BUDGETS ====================

export const createOrUpdateBudget = async (budget: CreateMonthlyBudget): Promise<MonthlyBudget> => {
  if (!db) throw new Error('Database not initialized');

  const existing = await db.getFirstAsync<IdRow>(
    'SELECT id FROM monthly_budgets WHERE categoryId = ? AND month = ? AND year = ?',
    [budget.categoryId, budget.month, budget.year]
  );

  const timestamp = now();

  if (existing) {
    await db.runAsync(
      'UPDATE monthly_budgets SET budgetAmount = ?, currency = ?, updatedAt = ? WHERE id = ?',
      [budget.budgetAmount, budget.currency, timestamp, existing.id]
    );
    return { ...budget, id: existing.id, createdAt: timestamp, updatedAt: timestamp };
  }

  const id = generateId();
  const newBudget: MonthlyBudget = {
    ...budget,
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await db.runAsync(
    `INSERT INTO monthly_budgets (id, categoryId, month, year, budgetAmount, currency, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, budget.categoryId, budget.month, budget.year, budget.budgetAmount, budget.currency, timestamp, timestamp]
  );

  return newBudget;
};

export const getBudgetsForMonth = async (month: number, year: number): Promise<MonthlyBudget[]> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getAllAsync(
    'SELECT * FROM monthly_budgets WHERE month = ? AND year = ?',
    [month, year]
  ) as MonthlyBudget[];
};

export const getBudgetForCategory = async (
  categoryId: string,
  month: number,
  year: number
): Promise<MonthlyBudget | null> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getFirstAsync(
    'SELECT * FROM monthly_budgets WHERE categoryId = ? AND month = ? AND year = ?',
    [categoryId, month, year]
  ) as MonthlyBudget | null;
};

export const deleteBudget = async (id: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync('DELETE FROM monthly_budgets WHERE id = ?', [id]);
};

// ==================== EXCHANGE RATES ====================

export const saveExchangeRate = async (
  fromCurrency: string,
  toCurrency: string,
  rate: number,
  validHours: number = 24
): Promise<ExchangeRate> => {
  if (!db) throw new Error('Database not initialized');

  const id = generateId();
  const fetchedAt = now();
  const validUntil = new Date(Date.now() + validHours * 60 * 60 * 1000).toISOString();

  // Eliminar tasa anterior
  await db.runAsync(
    'DELETE FROM exchange_rates WHERE fromCurrency = ? AND toCurrency = ?',
    [fromCurrency, toCurrency]
  );

  const newRate: ExchangeRate = {
    id,
    fromCurrency: fromCurrency as any,
    toCurrency: toCurrency as any,
    rate,
    fetchedAt,
    validUntil,
  };

  await db.runAsync(
    `INSERT INTO exchange_rates (id, fromCurrency, toCurrency, rate, fetchedAt, validUntil)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, fromCurrency, toCurrency, rate, fetchedAt, validUntil]
  );

  return newRate;
};

export const getExchangeRate = async (
  fromCurrency: string,
  toCurrency: string
): Promise<ExchangeRate | null> => {
  if (!db) throw new Error('Database not initialized');
  return await db.getFirstAsync(
    'SELECT * FROM exchange_rates WHERE fromCurrency = ? AND toCurrency = ? AND validUntil > ?',
    [fromCurrency, toCurrency, now()]
  ) as ExchangeRate | null;
};

// ==================== UTILIDADES ====================

export const getExpensesForMonth = async (month: number, year: number): Promise<Expense[]> => {
  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();
  return getExpenses({ startDate, endDate });
};

export const getTotalExpensesForCategory = async (
  categoryId: string,
  month: number,
  year: number
): Promise<number> => {
  if (!db) throw new Error('Database not initialized');

  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

  const result = await db.getFirstAsync(
    'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE categoryId = ? AND date >= ? AND date <= ?',
    [categoryId, startDate, endDate]
  ) as { total: number };

  return result.total;
};

export const closeDatabase = async (): Promise<void> => {
  if (db) {
    await db.closeAsync();
    db = null;
  }
};

// ==================== INCOMES (INGRESOS) ====================

export const createIncome = async (income: CreateIncome): Promise<Income> => {
  if (!db) throw new Error('Database not initialized');

  const id = generateId();
  const createdAt = now();
  const updatedAt = createdAt;

  const newIncome: Income = {
    id,
    ...income,
    createdAt,
    updatedAt,
  };

  await db.runAsync(
    `INSERT INTO incomes (id, amount, currency, type, description, savingsAccountId, date, isRecurring, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      income.amount,
      income.currency,
      income.type,
      income.description,
      income.savingsAccountId,
      income.date,
      income.isRecurring ? 1 : 0,
      createdAt,
      updatedAt,
    ]
  );

  return newIncome;
};

export const getIncomes = async (startDate?: string, endDate?: string): Promise<Income[]> => {
  if (!db) throw new Error('Database not initialized');

  let query = 'SELECT * FROM incomes';
  const params: SQLParams = [];

  if (startDate && endDate) {
    query += ' WHERE date >= ? AND date <= ?';
    params.push(startDate, endDate);
  }

  query += ' ORDER BY date DESC';

  const rows = await db.getAllAsync<IncomeRow>(query, params);
  return rows.map((row) => ({
    id: row.id,
    amount: row.amount,
    currency: row.currency as 'COP' | 'USD',
    type: row.type as Income['type'],
    description: row.description ?? '',
    savingsAccountId: row.savingsAccountId,
    date: row.date,
    isRecurring: row.isRecurring === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
};

export const getIncomeById = async (id: string): Promise<Income | null> => {
  if (!db) throw new Error('Database not initialized');
  const row = await db.getFirstAsync<IncomeRow>('SELECT * FROM incomes WHERE id = ?', [id]);
  if (!row) return null;
  return {
    id: row.id,
    amount: row.amount,
    currency: row.currency as 'COP' | 'USD',
    type: row.type as Income['type'],
    description: row.description ?? '',
    savingsAccountId: row.savingsAccountId,
    date: row.date,
    isRecurring: row.isRecurring === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};

export const updateIncome = async (id: string, updates: Partial<CreateIncome>): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  const setClauses: string[] = [];
  const values: SQLParams = [];

  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined) {
      if (key === 'isRecurring') {
        setClauses.push(`${key} = ?`);
        values.push(value ? 1 : 0);
      } else {
        setClauses.push(`${key} = ?`);
        values.push(value as SQLParam);
      }
    }
  });

  setClauses.push('updatedAt = ?');
  values.push(now());
  values.push(id);

  await db.runAsync(
    `UPDATE incomes SET ${setClauses.join(', ')} WHERE id = ?`,
    values
  );
};

export const deleteIncome = async (id: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync('DELETE FROM incomes WHERE id = ?', [id]);
};

export const getIncomesForMonth = async (month: number, year: number): Promise<Income[]> => {
  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();
  return getIncomes(startDate, endDate);
};

export const getTotalIncomeForMonth = async (month: number, year: number): Promise<{ COP: number; USD: number }> => {
  if (!db) throw new Error('Database not initialized');

  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

  const copResult = await db.getFirstAsync(
    "SELECT COALESCE(SUM(amount), 0) as total FROM incomes WHERE currency = 'COP' AND date >= ? AND date <= ?",
    [startDate, endDate]
  ) as { total: number };

  const usdResult = await db.getFirstAsync(
    "SELECT COALESCE(SUM(amount), 0) as total FROM incomes WHERE currency = 'USD' AND date >= ? AND date <= ?",
    [startDate, endDate]
  ) as { total: number };

  return { COP: copResult.total, USD: usdResult.total };
};

// ===================
// SAVINGS GOALS CRUD
// ===================

export const createSavingsGoal = async (goal: CreateSavingsGoal): Promise<SavingsGoal> => {
  if (!db) throw new Error('Database not initialized');

  const id = 'goal_' + Date.now();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO savings_goals (id, name, targetAmount, currentAmount, currency, deadline, icon, color, status, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      goal.name,
      goal.targetAmount,
      0,
      goal.currency,
      goal.deadline || null,
      goal.icon,
      goal.color,
      'active',
      now,
      now,
    ]
  );

  return {
    id,
    name: goal.name,
    targetAmount: goal.targetAmount,
    currentAmount: 0,
    currency: goal.currency,
    deadline: goal.deadline || null,
    icon: goal.icon,
    color: goal.color,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
};

export const getSavingsGoals = async (status?: GoalStatus): Promise<SavingsGoal[]> => {
  if (!db) throw new Error('Database not initialized');

  if (status) {
    const result = await db.getAllAsync<SavingsGoal>(
      'SELECT * FROM savings_goals WHERE status = ? ORDER BY createdAt DESC',
      [status]
    );
    return result;
  }

  const result = await db.getAllAsync<SavingsGoal>(
    'SELECT * FROM savings_goals ORDER BY createdAt DESC'
  );
  return result;
};

export const getSavingsGoalById = async (id: string): Promise<SavingsGoal | null> => {
  if (!db) throw new Error('Database not initialized');

  const result = await db.getFirstAsync<SavingsGoal>(
    'SELECT * FROM savings_goals WHERE id = ?',
    [id]
  );
  return result || null;
};

export const updateSavingsGoal = async (
  id: string,
  updates: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>
): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  const updateFields: string[] = [];
  const values: (string | number | null)[] = [];

  if (updates.name !== undefined) {
    updateFields.push('name = ?');
    values.push(updates.name);
  }
  if (updates.targetAmount !== undefined) {
    updateFields.push('targetAmount = ?');
    values.push(updates.targetAmount);
  }
  if (updates.currentAmount !== undefined) {
    updateFields.push('currentAmount = ?');
    values.push(updates.currentAmount);
  }
  if (updates.currency !== undefined) {
    updateFields.push('currency = ?');
    values.push(updates.currency);
  }
  if (updates.deadline !== undefined) {
    updateFields.push('deadline = ?');
    values.push(updates.deadline);
  }
  if (updates.icon !== undefined) {
    updateFields.push('icon = ?');
    values.push(updates.icon);
  }
  if (updates.color !== undefined) {
    updateFields.push('color = ?');
    values.push(updates.color);
  }
  if (updates.status !== undefined) {
    updateFields.push('status = ?');
    values.push(updates.status);
  }

  updateFields.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(
    `UPDATE savings_goals SET ${updateFields.join(', ')} WHERE id = ?`,
    values
  );
};

export const deleteSavingsGoal = async (id: string): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?', [id]);
};

export const addToSavingsGoal = async (id: string, amount: number): Promise<SavingsGoal | null> => {
  if (!db) throw new Error('Database not initialized');

  const goal = await getSavingsGoalById(id);
  if (!goal) return null;

  const newAmount = goal.currentAmount + amount;
  const newStatus: GoalStatus = newAmount >= goal.targetAmount ? 'completed' : goal.status;

  await db.runAsync(
    'UPDATE savings_goals SET currentAmount = ?, status = ?, updatedAt = ? WHERE id = ?',
    [newAmount, newStatus, new Date().toISOString(), id]
  );

  return {
    ...goal,
    currentAmount: newAmount,
    status: newStatus,
    updatedAt: new Date().toISOString(),
  };
};

// ==================== UTILIDADES ====================

/**
 * Borrar TODOS los datos de la base de datos
 * ⚠️ CUIDADO: Esta acción es irreversible
 */
export const clearAllData = async (): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  
  await db.execAsync(`
    DELETE FROM expenses;
    DELETE FROM incomes;
    DELETE FROM credit_cards;
    DELETE FROM savings_accounts;
    DELETE FROM monthly_budgets;
    DELETE FROM savings_goals;
    DELETE FROM exchange_rates;
  `);
};

/**
 * Obtener estadísticas de la base de datos
 */
export const getDatabaseStats = async (): Promise<{
  expenses: number;
  incomes: number;
  creditCards: number;
  savingsAccounts: number;
  budgets: number;
  goals: number;
}> => {
  if (!db) throw new Error('Database not initialized');
  
  const [expenses] = await db.getAllAsync<{ count: number }>('SELECT COUNT(*) as count FROM expenses');
  const [incomes] = await db.getAllAsync<{ count: number }>('SELECT COUNT(*) as count FROM incomes');
  const [creditCards] = await db.getAllAsync<{ count: number }>('SELECT COUNT(*) as count FROM credit_cards');
  const [savingsAccounts] = await db.getAllAsync<{ count: number }>('SELECT COUNT(*) as count FROM savings_accounts');
  const [budgets] = await db.getAllAsync<{ count: number }>('SELECT COUNT(*) as count FROM monthly_budgets');
  const [goals] = await db.getAllAsync<{ count: number }>('SELECT COUNT(*) as count FROM savings_goals');
  
  return {
    expenses: expenses?.count || 0,
    incomes: incomes?.count || 0,
    creditCards: creditCards?.count || 0,
    savingsAccounts: savingsAccounts?.count || 0,
    budgets: budgets?.count || 0,
    goals: goals?.count || 0,
  };
};

/**
 * Recalcular saldos de todas las cuentas de ahorro basado en movimientos
 * Útil para sincronizar saldos después de importar datos
 */
export const recalculateSavingsBalances = async (): Promise<void> => {
  if (!db) throw new Error('Database not initialized');
  
  // Obtener todas las cuentas de ahorro
  const accounts = await getSavingsAccounts();
  
  for (const account of accounts) {
    // Calcular ingresos en COP
    const [incomeCOP] = await db.getAllAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(amount), 0) as total FROM incomes 
       WHERE savingsAccountId = ? AND currency = 'COP'`,
      [account.id]
    );
    
    // Calcular ingresos en USD
    const [incomeUSD] = await db.getAllAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(amount), 0) as total FROM incomes 
       WHERE savingsAccountId = ? AND currency = 'USD'`,
      [account.id]
    );
    
    // Calcular gastos en COP (paymentSource type=savings, id=account.id)
    const [expenseCOP] = await db.getAllAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(amount), 0) as total FROM expenses 
       WHERE paymentSourceType = 'savings' 
       AND paymentSourceId = ? 
       AND currency = 'COP'`,
      [account.id]
    );
    
    // Calcular gastos en USD
    const [expenseUSD] = await db.getAllAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(amount), 0) as total FROM expenses 
       WHERE paymentSourceType = 'savings' 
       AND paymentSourceId = ? 
       AND currency = 'USD'`,
      [account.id]
    );
    
    // Calcular saldo = ingresos - gastos
    const balanceCOP = (incomeCOP?.total || 0) - (expenseCOP?.total || 0);
    const balanceUSD = (incomeUSD?.total || 0) - (expenseUSD?.total || 0);
    
    // Actualizar saldo
    await updateSavingsBalance(
      account.id,
      Math.max(0, balanceCOP),
      Math.max(0, balanceUSD)
    );
    
    console.log(`Saldo actualizado para ${account.name}: COP ${balanceCOP/100}, USD ${balanceUSD/100}`);
  }
};
