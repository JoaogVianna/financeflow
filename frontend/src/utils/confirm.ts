import { Alert, Platform } from 'react-native';

/** Confirma ações destrutivas com diálogo nativo e também em navegadores. */
export function confirmDestructive(title: string, message: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: action },
  ]);
}
