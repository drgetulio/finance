import type { Category, PaymentMethod } from './types';

/** Categorias padrão brasileiras (editáveis em Ajustes) */
export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Alimentação', icon: '🍽️', color: '#FF9500', type: 'expense', budget: null, sort: 0 },
  { name: 'Mercado', icon: '🛒', color: '#34C759', type: 'expense', budget: null, sort: 1 },
  { name: 'Transporte', icon: '🚗', color: '#007AFF', type: 'expense', budget: null, sort: 2 },
  { name: 'Moradia', icon: '🏠', color: '#5856D6', type: 'expense', budget: null, sort: 3 },
  { name: 'Saúde', icon: '💊', color: '#FF2D55', type: 'expense', budget: null, sort: 4 },
  { name: 'Educação', icon: '📚', color: '#AF52DE', type: 'expense', budget: null, sort: 5 },
  { name: 'Lazer', icon: '🎬', color: '#FF3B30', type: 'expense', budget: null, sort: 6 },
  { name: 'Viagem', icon: '✈️', color: '#30B0C7', type: 'expense', budget: null, sort: 7 },
  { name: 'Vestuário', icon: '👕', color: '#FFCC00', type: 'expense', budget: null, sort: 8 },
  { name: 'Assinaturas', icon: '📺', color: '#FF9500', type: 'expense', budget: null, sort: 9 },
  { name: 'Pets', icon: '🐾', color: '#A2845E', type: 'expense', budget: null, sort: 10 },
  { name: 'Presentes', icon: '🎁', color: '#FF2D55', type: 'expense', budget: null, sort: 11 },
  { name: 'Impostos e taxas', icon: '🧾', color: '#8E8E93', type: 'expense', budget: null, sort: 12 },
  { name: 'Outros', icon: '📦', color: '#8E8E93', type: 'expense', budget: null, sort: 13 },
  { name: 'Salário', icon: '💼', color: '#34C759', type: 'income', budget: null, sort: 14 },
  { name: 'Plantões', icon: '🩺', color: '#30B0C7', type: 'income', budget: null, sort: 15 },
  { name: 'Investimentos', icon: '📈', color: '#007AFF', type: 'income', budget: null, sort: 16 },
  { name: 'Outras receitas', icon: '➕', color: '#8E8E93', type: 'income', budget: null, sort: 17 },
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  debit: 'Débito',
  credit: 'Crédito',
  cash: 'Dinheiro',
  other: 'Outro',
};

export const PAYMENT_METHODS: PaymentMethod[] = ['pix', 'credit', 'debit', 'cash', 'other'];

/** Cores disponíveis para categorias/cartões/membros */
export const PALETTE = [
  '#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#30B0C7',
  '#007AFF', '#5856D6', '#AF52DE', '#FF2D55', '#A2845E', '#8E8E93',
];

/** Emojis sugeridos para categorias */
export const CATEGORY_EMOJIS = [
  '🍽️', '🛒', '🚗', '🏠', '💊', '📚', '🎬', '✈️', '👕', '📺',
  '🐾', '🎁', '🧾', '📦', '💼', '🩺', '📈', '➕', '☕', '🍕',
  '⛽', '🚌', '💇', '🏋️', '🎮', '🎵', '📱', '💻', '🧸', '⚽',
];
