export function parseMoney(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function validateGoal(name: string, amountText: string, dueDate: string): string | null {
  if (name.trim().length < 2) return 'Informe um nome com pelo menos 2 caracteres.';
  if (parseMoney(amountText) === null) return 'Informe um valor desejado válido.';
  if (dueDate && !isIsoDate(dueDate)) return 'Informe um prazo válido no formato AAAA-MM-DD.';
  return null;
}

export function validateBudget(categoryId: number | null, amountText: string): string | null {
  if (!categoryId) return 'Escolha uma categoria.';
  if (parseMoney(amountText) === null) return 'Informe um limite válido.';
  return null;
}

export function validateTransaction(description: string, amountText: string, date: string, categoryId: number | null): string | null {
  if (!description.trim()) return 'Informe uma descrição.';
  if (parseMoney(amountText) === null) return 'Informe um valor válido.';
  if (!isIsoDate(date)) return 'Informe uma data válida.';
  if (!categoryId) return 'Escolha uma categoria.';
  return null;
}
