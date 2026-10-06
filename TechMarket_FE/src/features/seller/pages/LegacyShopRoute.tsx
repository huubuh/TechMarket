import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import { SCOPE_ISSUE_MESSAGES, type ScopeIssue } from '@/features/identity/scope';

export default function LegacyShopRoute({ destination }: { destination: 'profile' | 'listings' }) {
  const identity = useActiveIdentity();
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const location = useLocation();
  const navigate = useNavigate();
  const activateShop = useShopScopeAction({
    ensureShop: identity.ensureShop,
    setScope,
  });
  const [shopIssue, setShopIssue] = useState<ScopeIssue | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const redirect = async () => {
      const result = await activateShop();
      if (cancelled || result.status === 'stale') return;
      if (result.status === 'issue') {
        setShopIssue(result.issue);
        return;
      }

      setShopIssue(null);
      if (destination === 'listings') {
        const params = new URLSearchParams(location.search);
        params.set('scope', 'SHOP');
        navigate('/my/listings?' + params.toString(), { replace: true });
      } else {
        navigate('/profile', { replace: true });
      }
    };

    void redirect();
    return () => { cancelled = true; };
  }, [activateShop, destination, location.search, navigate, retryVersion]);

  if (!shopIssue) {
    return <main className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Đang chuyển sang chế độ cửa hàng...</main>;
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <p role="alert" className="text-sm text-status-danger-strong">{SCOPE_ISSUE_MESSAGES[shopIssue]}</p>
      <div className="mt-4 flex justify-center gap-2">
        {shopIssue === 'SHOP_MISSING' && <Button onClick={() => navigate('/seller/register')}>Đăng ký cửa hàng</Button>}
        <Button
          variant="outline"
          onClick={() => {
            setScope('PERSONAL');
            navigate(destination === 'listings' ? '/my/listings' : '/profile', { replace: true });
          }}
        >
          Về cá nhân
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setShopIssue(null);
            setRetryVersion((version) => version + 1);
          }}
        >
          Thử lại
        </Button>
      </div>
    </main>
  );
}
