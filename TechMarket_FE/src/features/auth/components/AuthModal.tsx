import { useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Modal, message } from '@/components/ui/antd';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore, type AuthModalTab } from '@/features/auth/authModalStore';
import ForgotPasswordForm from './ForgotPasswordForm';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import VerifyOtpForm from './VerifyOtpForm';

const TABS: Array<{ value: AuthModalTab; label: string }> = [
  { value: 'login', label: 'Đăng nhập' },
  { value: 'register', label: 'Đăng ký' },
];

function SubView({ title, subtitle, onBack, children }: {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onBack}
        aria-label="Quay lại"
        className="mb-2 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>
      <header className="mb-5 space-y-1.5 text-center">
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className="break-all text-sm text-slate-500">{subtitle}</p>
      </header>
      {children}
    </>
  );
}

// Đăng nhập, đăng ký, xác minh OTP và quên mật khẩu ngay trên trang đang xem.
export default function AuthModal() {
  const { open, tab, openAuthModal, closeAuthModal } = useAuthModalStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [forgotEmail, setForgotEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('');

  const finish = () => {
    closeAuthModal();
    const name = useAuthStore.getState().user?.fullName;
    void message.success(name ? `Chào mừng, ${name}!` : 'Đăng nhập thành công');
  };

  // Đặt lại mật khẩu xong thì về thẻ Đăng nhập, điền sẵn email.
  const handlePasswordReset = (email: string) => {
    setForgotEmail(null);
    setLoginEmail(email);
    openAuthModal('login');
    void message.success('Đặt lại mật khẩu thành công, mời bạn đăng nhập.');
  };

  return (
    <Modal
      open={open && !isAuthenticated}
      onCancel={closeAuthModal}
      afterOpenChange={(visible) => {
        if (visible) return;
        setOtpEmail(null);
        setForgotEmail(null);
        setLoginEmail('');
      }}
      footer={null}
      width={440}
      centered
      destroyOnHidden
    >
      <div className="px-1 pb-1 pt-2 sm:px-3">
        {otpEmail ? (
          <SubView title="Nhập mã xác minh" subtitle={otpEmail} onBack={() => setOtpEmail(null)}>
            <VerifyOtpForm email={otpEmail} onVerified={finish} />
          </SubView>
        ) : forgotEmail !== null ? (
          <SubView
            title="Khôi phục mật khẩu"
            subtitle="Nhận mã OTP qua email để đặt mật khẩu mới"
            onBack={() => setForgotEmail(null)}
          >
            <ForgotPasswordForm defaultEmail={forgotEmail} onReset={handlePasswordReset} />
          </SubView>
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
              <LoginForm
                defaultEmail={loginEmail}
                onSuccess={finish}
                onVerifyEmail={setOtpEmail}
                onForgotPassword={setForgotEmail}
              />
            ) : (
              <RegisterForm onRegistered={setOtpEmail} onGoogleSuccess={finish} />
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
