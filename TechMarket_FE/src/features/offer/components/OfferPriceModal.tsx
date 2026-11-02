import { useState, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/components/ui/antd';
import { formatPrice } from '@/features/chat/utils/chatFormatters';

interface OfferPriceModalProps {
  title: string;
  listingPrice: number;
  submitting: boolean;
  error: string | null;
  onSubmit: (price: number) => void;
  onClose: () => void;
}

export default function OfferPriceModal({
  title,
  listingPrice,
  submitting,
  error,
  onSubmit,
  onClose,
}: OfferPriceModalProps) {
  const [price, setPrice] = useState(0);
  const [inputError, setInputError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (price <= 0 || price >= listingPrice) {
      setInputError(`Giá đề nghị phải lớn hơn 0 và thấp hơn ${formatPrice(listingPrice)}.`);
      return;
    }
    setInputError(null);
    onSubmit(price);
  };

  return (
    <Modal open centered onCancel={onClose} footer={null} width={400} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <p className="text-sm text-slate-500">
          Giá đang đăng: <span className="tm-price font-semibold">{formatPrice(listingPrice)}</span>
        </p>
        <Input
          autoFocus
          inputMode="numeric"
          aria-label="Giá đề nghị"
          placeholder="Nhập giá bạn muốn"
          suffix="₫"
          value={price ? new Intl.NumberFormat('vi-VN').format(price) : ''}
          onChange={(event) => setPrice(Number(event.target.value.replace(/\D/g, '')))}
        />
        {(inputError || error) && <p className="text-xs text-status-danger">{inputError || error}</p>}
        <div className="flex justify-end gap-3">
          <Button htmlType="button" onClick={onClose}>
            Hủy
          </Button>
          <Button type="primary" htmlType="submit" loading={submitting}>
            Gửi đề nghị
          </Button>
        </div>
      </form>
    </Modal>
  );
}
