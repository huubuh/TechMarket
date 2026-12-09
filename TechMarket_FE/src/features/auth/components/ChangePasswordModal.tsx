import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { KeyRound, Lock } from "lucide-react";
import { Input, Modal, message } from "@/components/ui/antd";
import { authApi } from "@/features/auth/services/authApi";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ChangePasswordModal({
  open,
  onClose,
}: ChangePasswordModalProps) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
  }, [open]);

  const mutation = useMutation({
    mutationFn: async () => {
      const response = await authApi.changePassword(oldPassword, newPassword);
      if (!response.success) {
        throw new Error(response.message || "Đổi mật khẩu thất bại.");
      }
    },
    onSuccess: () => {
      message.success("Đã cập nhật mật khẩu thành công!");
      onClose();
    },
    onError: (err) => {
      setError(
        err instanceof Error
          ? err.message
          : "Mật khẩu hiện tại không đúng hoặc không thể cập nhật.",
      );
    },
  });

  const handleSubmit = () => {
    if (!oldPassword) {
      setError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (oldPassword === newPassword) {
      setError("Mật khẩu mới phải khác mật khẩu hiện tại.");
      return;
    }
    setError(null);
    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      centered
      width={440}
      title={
        <span className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-slate-600" />
          Đổi mật khẩu
        </span>
      }
      okText="Cập nhật mật khẩu"
      cancelText="Hủy"
      confirmLoading={mutation.isPending}
      cancelButtonProps={{ disabled: mutation.isPending }}
      onCancel={() => {
        if (!mutation.isPending) onClose();
      }}
      onOk={handleSubmit}
    >
      <div className="space-y-3.5 pt-2 text-sm">
        <div className="space-y-1">
          <label
            htmlFor="modal-old-password"
            className="block text-xs font-semibold text-slate-700"
          >
            Mật khẩu hiện tại *
          </label>
          <Input.Password
            id="modal-old-password"
            autoFocus
            prefix={<Lock className="h-3.5 w-3.5 text-slate-400" />}
            value={oldPassword}
            placeholder="Nhập mật khẩu hiện tại"
            onChange={(e) => {
              setOldPassword(e.target.value);
              setError(null);
            }}
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="modal-new-password"
            className="block text-xs font-semibold text-slate-700"
          >
            Mật khẩu mới *
          </label>
          <Input.Password
            id="modal-new-password"
            prefix={<Lock className="h-3.5 w-3.5 text-slate-400" />}
            value={newPassword}
            placeholder="Tối thiểu 6 ký tự"
            onChange={(e) => {
              setNewPassword(e.target.value);
              setError(null);
            }}
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="modal-confirm-password"
            className="block text-xs font-semibold text-slate-700"
          >
            Xác nhận mật khẩu mới *
          </label>
          <Input.Password
            id="modal-confirm-password"
            prefix={<Lock className="h-3.5 w-3.5 text-slate-400" />}
            value={confirmPassword}
            placeholder="Nhập lại mật khẩu mới"
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setError(null);
            }}
            onPressEnter={handleSubmit}
          />
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-status-danger-strong">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
