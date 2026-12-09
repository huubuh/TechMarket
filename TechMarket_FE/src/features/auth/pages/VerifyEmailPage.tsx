import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import Link from '@/components/ui/Link';
import { useRouter, useSearchParams } from '@/app/hooks';
import VerifyOtpForm from '@/features/auth/components/VerifyOtpForm';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  return (
    <section aria-labelledby="verify-email-title" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <header className="mb-6 space-y-2 text-center">
        <h1 id="verify-email-title" className="text-2xl font-bold tracking-tight text-slate-900">Xác thực mã OTP Email</h1>
        <p className="text-sm leading-6 text-slate-500">
          Mã OTP 6 chữ số đã được gửi tới Gmail{' '}
          <strong className="break-all font-semibold text-slate-700">{email}</strong>
        </p>
      </header>

      <VerifyOtpForm email={email} onVerified={() => setTimeout(() => router.push('/'), 1200)} />

      <p className="mt-5 border-t border-slate-100 pt-5 text-center text-sm leading-6 text-slate-500">
        Chưa nhận được email? Kiểm tra thư mục Spams hoặc{' '}
        <Link href="/register" className="font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600">
          Đăng ký lại
        </Link>
      </p>
    </section>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <main className="mx-auto my-auto w-full max-w-md space-y-4">
        <Link
          href="/"
          aria-label="Về trang chủ TechMarket.AI"
          className="mx-auto flex w-fit items-center text-sm font-semibold text-slate-600 transition-colors hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
        >
          &larr;&nbsp; TechMarket.AI
        </Link>

        <Suspense
          fallback={
            <div className="flex min-h-40 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 shadow-sm">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-cyan-600" /> Đang tải trang xác thực...
            </div>
          }
        >
          <VerifyEmailContent />
        </Suspense>
      </main>
    </div>
  );
}
