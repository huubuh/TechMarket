import { Outlet } from 'react-router-dom';
import Footer from '@/components/ui/Footer';
import Header from '@/components/ui/Header';
import ScrollToTop from '@/components/ui/ScrollToTop';

interface PublicLayoutProps {
  minimal?: boolean;
}

export default function PublicLayout({ minimal = false }: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <ScrollToTop />
      {!minimal && <Header />}
      <main className="flex-1">
        <Outlet />
      </main>
      {!minimal && <Footer />}
    </div>
  );
}
