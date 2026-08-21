import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Providers from './providers';

const inter = Inter({ subsets: ['latin', 'vietnamese'] });

export const metadata: Metadata = {
  title: 'TechMarket.AI — Sàn Thương mại Điện tử Linh kiện PC & Trợ lý AI Tư vấn',
  description:
    'Nền tảng mua bán, trao đổi linh kiện máy tính, laptop, PC đồ họa. Tích hợp AI RAG tư vấn tối ưu cấu hình theo ngân sách và kiểm tra tương thích phần cứng.',
  keywords: [
    'linh kiện pc',
    'mua bán máy tính cũ',
    'card màn hình',
    'cpu intel amd',
    'tư vấn build pc',
    'trợ lý ai pc',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${inter.className} h-full antialiased light`}>
      <body className="bg-slate-50 text-slate-900 min-h-full flex flex-col selection:bg-cyan-500 selection:text-white transition-colors duration-200">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
