import { Outlet } from 'react-router-dom';
import Footer from '@/components/ui/Footer';
import Header from '@/components/ui/Header';
import ScrollToTop from '@/components/ui/ScrollToTop';
import ChatDock from '@/features/chat/components/ChatDock';
import AiChatWidget from '@/features/ai/components/AiChatWidget';
import RouteBreadcrumbBar from '@/layouts/RouteBreadcrumbBar';

interface PublicLayoutProps {
  fullScreen?: boolean;
}

export default function PublicLayout({ fullScreen = false }: PublicLayoutProps) {
  return (
    <div
      className={`tm-public-layout flex min-h-screen flex-col bg-slate-50 text-slate-900 ${fullScreen ? 'h-screen overflow-hidden' : ''}`}
    >
      <ScrollToTop />
      <Header />
      {!fullScreen && <RouteBreadcrumbBar />}
      <main className={fullScreen ? 'flex min-h-0 flex-1 flex-col' : 'flex-1'}>
        <Outlet />
      </main>
      {!fullScreen && <ChatDock />}
      {!fullScreen && <AiChatWidget />}
      {!fullScreen && <Footer />}
    </div>
  );
}
