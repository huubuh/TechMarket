import { useContext } from 'react';

import { ConfirmContext, type ConfirmFn } from './confirmContext';

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm phải dùng bên trong ConfirmDialogProvider');
  return confirm;
}
