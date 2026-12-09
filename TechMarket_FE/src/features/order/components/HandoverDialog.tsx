import { useState } from 'react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface HandoverDialogProps {
  open: boolean;
  orderCode: string;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (code: string) => void;
}

export default function HandoverDialog({ open, orderCode, submitting, error, onClose, onSubmit }: HandoverDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      {open && <HandoverForm orderCode={orderCode} submitting={submitting} error={error} onSubmit={onSubmit} />}
    </AlertDialog>
  );
}

function HandoverForm({ orderCode, submitting, error, onSubmit }: Omit<HandoverDialogProps, 'open' | 'onClose'>) {
  const [code, setCode] = useState('');
  const valid = /^\d{6}$/.test(code);

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Xác nhận đã giao hàng #{orderCode}</AlertDialogTitle>
        <AlertDialogDescription>
          Nhập mã 6 số người mua đưa sau khi đã kiểm tra hàng. Mã đúng thì đơn hoàn tất ngay.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <form
        id="handover-form"
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) onSubmit(code);
        }}
      >
        <Input
          aria-label="Mã bàn giao"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
          placeholder="______"
          className="h-12 text-center font-mono text-xl tracking-[0.5em]"
          autoFocus
        />
        {error && <p role="alert" className="text-xs text-status-danger-strong">{error}</p>}
      </form>

      <AlertDialogFooter>
        <AlertDialogCancel>Quay lại</AlertDialogCancel>
        <Button type="submit" form="handover-form" disabled={!valid || submitting}>Xác nhận đã giao</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
