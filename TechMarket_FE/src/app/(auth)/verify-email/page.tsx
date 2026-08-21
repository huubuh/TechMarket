'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Cpu, ShieldCheck, ArrowRight, AlertCircle, Loader2, RefreshCw, Sparkles, Clock } from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { AuthResponse } from '@/types/auth';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email') || '';
  const tokenParam = searchParams.get('token') || '';

  const setAuth = useAuthStore((state) => state.setAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const initAuthFromStorage = useAuthStore((state) => state.initAuthFromStorage);

  const [email] = useState(emailParam);
  const [token] = useState(tokenParam);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [autoVerifying, setAutoVerifying] = useState(!!tokenParam);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [timer, setTimer] = useState(600); // 10 minutes (600 seconds)

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Auto 1-Click Verification if token is present in URL (Tab B)
  useEffect(() => {
    if (tokenParam && emailParam) {
      handleAutoVerifyToken(emailParam, tokenParam);
    }
  }, [tokenParam, emailParam]);

  // Instant Cross-Tab Sync via BroadcastChannel & Storage Event
  useEffect(() => {
    initAuthFromStorage();

    if (isAuthenticated) {
      setSuccessMsg('Tài khoản đã được kích hoạt thành công! Đang chuyển đến trang chủ...');
      setTimeout(() => {
        router.push('/');
      }, 1000);
    }

    // 1. BroadcastChannel Listener (Instant inter-tab communication)
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('techmarket_auth_channel');
      channel.onmessage = (event) => {
        if (event.data?.type === 'AUTH_VERIFIED' && event.data?.response) {
          setAuth(event.data.response); // Hydrate auth in Tab A immediately!
          setSuccessMsg('Tài khoản đã được kích hoạt 1-Click thành công từ Gmail! Đang tự động chuyển về trang chủ...');
          setTimeout(() => {
            router.push('/');
          }, 1000);
        }
      };
    } catch (e) {}

    // 2. Storage Event Listener (triggers when accessToken is set in another tab)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'accessToken' && e.newValue) {
        initAuthFromStorage();
        setSuccessMsg('Tài khoản đã được kích hoạt thành công! Đang tự động chuyển hướng...');
        setTimeout(() => {
          router.push('/');
        }, 1000);
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      if (channel) channel.close();
    };
  }, [isAuthenticated, initAuthFromStorage, setAuth, router]);

  // 10-minute countdown timer
  useEffect(() => {
    const countdown = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  const handleAutoVerifyToken = async (targetEmail: string, targetToken: string) => {
    setAutoVerifying(true);
    setError(null);

    try {
      const res = await fetchApi<AuthResponse>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, token: targetToken }),
      });

      if (res.success && res.data) {
        setSuccessMsg('Kích hoạt tài khoản 1-Click thành công! Đang tự động đăng nhập...');
        setAuth(res.data);
        setTimeout(() => {
          router.push('/');
        }, 1200);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Link kích hoạt 1-Click không hợp lệ hoặc đã hết hạn (sau 10 phút).');
      }
    } finally {
      setAutoVerifying(false);
    }
  };

  const handleChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return;
    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số mã OTP.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetchApi<AuthResponse>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email, otpCode }),
      });

      if (res.success && res.data) {
        setSuccessMsg('Xác thực mã OTP thành công! Đang tự động đăng nhập...');
        setAuth(res.data);
        setTimeout(() => {
          router.push('/');
        }, 1200);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Mã OTP không hợp lệ hoặc đã hết hạn.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetchApi<void>('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      if (res.success) {
        setSuccessMsg('Đã gửi lại Email chứa Link kích hoạt 1-Click & Mã OTP mới (hiệu lực 10 phút).');
        setTimer(600); // Reset 10-minute timer
        setOtp(['', '', '', '', '', '']);
      }
    } catch {
      setError('Gửi lại email kích hoạt thất bại. Vui lòng thử lại sau.');
    } finally {
      setResending(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (autoVerifying) {
    return (
      <div className="w-full max-w-md p-8 rounded-2xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
        <div className="p-3 rounded-2xl bg-cyan-50 border border-cyan-200 inline-block text-cyan-600">
          <Sparkles className="w-8 h-8 animate-spin" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Đang kích hoạt tài khoản 1-Click...</h2>
        <p className="text-xs text-slate-500">Vui lòng chờ trong giây lát, hệ thống đang xác thực yêu cầu của bạn.</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2 font-bold text-2xl tracking-wide text-slate-900">
          <div className="p-2 rounded-xl bg-cyan-600 text-white shadow-lg shadow-cyan-600/30">
            <Cpu className="w-6 h-6" />
          </div>
          <span>
            TechMarket<span className="text-cyan-600">.AI</span>
          </span>
        </Link>
        <h1 className="text-xl font-bold text-slate-900 pt-2 flex items-center justify-center gap-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <span>Xác thực Email tài khoản</span>
        </h1>
        <p className="text-xs text-slate-500">
          Email kích hoạt 1-Click & Mã OTP đã gửi tới <strong className="text-cyan-600">{email}</strong>
        </p>
      </div>

      {/* Card Form */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-xl space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Expiry Alert Banner when timer reaches 0 */}
        {timer === 0 ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Mã OTP & Link kích hoạt đã hết hạn (sau 10 phút)!</span>
            </div>
            <p className="text-[11px] text-amber-700">
              Vui lòng bấm nút <strong>"Gửi lại Email kích hoạt"</strong> bên dưới để nhận mã OTP và Link 1-Click mới.
            </p>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition flex items-center justify-center gap-2 shadow-md shadow-amber-600/20"
            >
              {resending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span>Gửi lại Email kích hoạt ngay</span>
            </button>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-100 text-center text-xs text-cyan-800 space-y-1">
            <p className="font-semibold text-cyan-900">💡 Mẹo kích hoạt siêu nhanh:</p>
            <p className="text-[11px] text-slate-600">
              Mở Gmail và bấm nút <strong className="text-cyan-700">"🚀 KÍCH HOẠT TÀI KHOẢN 1-CLICK"</strong> để tự động đăng nhập ngay!
            </p>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-600 text-center block">
              Hoặc nhập mã OTP 6 chữ số thủ công:
            </label>
            <div className="flex justify-between items-center gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  disabled={timer === 0}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-11 h-13 sm:w-12 sm:h-14 bg-slate-50 border-2 border-slate-300 focus:border-cyan-600 focus:bg-white rounded-xl text-center font-black text-xl text-cyan-700 focus:outline-none transition shadow-sm disabled:opacity-40"
                />
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center text-xs text-slate-500">
            <span>Hiệu lực OTP: <strong className={timer === 0 ? 'text-amber-600 font-bold' : 'text-cyan-600 font-bold'}>{formatTime(timer)}</strong></span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || (timer > 540 && timer < 600)}
              className="text-cyan-600 hover:underline flex items-center gap-1 font-semibold disabled:opacity-40"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Gửi lại Email
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || otp.join('').length !== 6 || timer === 0}
            className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <>
                <span>Xác nhận mã OTP</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          Chưa nhận được email? Kiểm tra thư mục Spams hoặc{' '}
          <Link href="/register" className="text-cyan-600 hover:underline font-semibold">
            Đăng ký lại
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-cyan-600 animate-spin" /> Đang tải trang xác thực...
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
