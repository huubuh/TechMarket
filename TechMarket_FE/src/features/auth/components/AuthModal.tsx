import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Modal, message } from '@/components/ui/antd';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore, type AuthModalTab } from '@/features/auth/authModalStore';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import VerifyOtpForm from './VerifyOtpForm';

const TABS: Array<{ value: AuthModalTab; label: string }> = [
  { value: 'login', label: 'Đăng nhập' },
  { value: 'register', label: 'Đăng ký' },
];

// Đăng nhập, đăng ký và xác minh OTP ngay trên trang đang xem.
export default function AuthModal() {
  const { open, tab, openAuthModal, closeAuthModal } = useAuthModalStore();
  const { pathname } = useLocation();
  const [otpEmail, setOtpEmail] = useState<string | null>(null);

  // Rời trang (ví dụ bấm "Quên mật khẩu?") thì đóng modal.
  useEffect(() => {
    closeAuthModal();
  }, [pathname, closeAuthModal]);

  const finish = () => {
    closeAuthModal();
    const name = useAuthStore.getState().user?.fullName;
    void message.success(name ? `Chào mừng, ${name}!` : 'Đăng nhập thành công');
  };

  return (
    <Modal
      open={open}
      onCancel={closeAuthModal}
      afterOpenChange={(visible) => {
        if (!visible) setOtpEmail(null);
      }}
      footer={null}
      width={440}
      centered
      destroyOnHidden
    >
      <div className="px-1 pb-1 pt-2 sm:px-3">
        {otpEmail ? (
          <>
            <button
              type="button"
              onClick={() => setOtpEmail(null)}
              aria-label="Quay lại"
              className="mb-2 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <header className="mb-5 space-y-1.5 text-center">
              <h2 className="text-xl font-bold text-slate-900">Nhập mã xác minh</h2>
              <p className="break-all text-sm text-slate-500">{otpEmail}</p>
            </header>
            <VerifyOtpForm email={otpEmail} onVerified={finish} />
          </>
        ) : (
          <>
            <header className="mb-5 flex flex-col items-center gap-3 text-center">
              <img src="/TechMarket.svg" alt="TechMarket" className="h-9 w-auto" />
              <div role="tablist" aria-label="Đăng nhập hoặc đăng ký" className="flex gap-1 rounded-full bg-slate-100 p-1">
                {TABS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.value}
                    onClick={() => openAuthModal(item.value)}
                    className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                      tab === item.value ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </header>
            {tab === 'login' ? (
              <LoginForm onSuccess={finish} onVerifyEmail={setOtpEmail} />
            ) : (
              <RegisterForm onRegistered={setOtpEmail} onGoogleSuccess={finish} />
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
