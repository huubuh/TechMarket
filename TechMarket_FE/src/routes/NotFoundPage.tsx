import Link from '@/components/ui/Link';

export default function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] items-center justify-center overflow-hidden px-4 text-center">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-12">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-cyan-50 text-lg font-semibold text-cyan-700">
          404
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">Không tìm thấy trang</h1>
        <p className="mt-3 text-sm text-slate-500">Đường dẫn bạn mở chưa có trong ứng dụng.</p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
