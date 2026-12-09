import { GoogleOAuthProvider } from '@react-oauth/google';
import { Provider } from 'react-redux';
import { store } from './store';
import { ChatRealtimeProvider } from '@/features/chat/realtime/ChatRealtimeProvider';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <GoogleOAuthProvider clientId={googleClientId}>
        <ChatRealtimeProvider>{children}</ChatRealtimeProvider>
      </GoogleOAuthProvider>
    </Provider>
  );
}
