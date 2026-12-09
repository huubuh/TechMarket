import { useCallback, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { matchPath, useLocation } from 'react-router-dom';
import BreadcrumbBar, { type BreadcrumbItem } from '@/components/ui/BreadcrumbBar';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import { findCategoryPath, type CategoryOption } from '@/features/listing/types';
import { communityQueryKeys } from '@/features/community/queryKeys';
import { sellerQueryKeys } from '@/features/seller/queryKeys';

interface BreadcrumbResource {
  title?: string;
  shopName?: string;
  category?: { name: string; slug: string };
}

const PAGE_LABELS: Record<string, string> = {
  '/community': 'Cộng đồng',
  '/shops': 'Cửa hàng',
};

export default function RouteBreadcrumbBar() {
  const { pathname, search } = useLocation();
  const queryClient = useQueryClient();
  const cache = queryClient.getQueryCache();
  const subscribe = useCallback((onChange: () => void) => cache.subscribe(onChange), [cache]);
  // Chỉ lấy trang khám phá sản phẩm; không nhận route đăng/chỉnh sửa tin.
  const listingId = pathname === '/listings/create' ? undefined : matchPath('/listings/:id', pathname)?.params.id;
  const threadId = matchPath('/community/thread/:id', pathname)?.params.id;
  const shopId = matchPath('/shops/:id', pathname)?.params.id;
  const resourceKey = listingId ? listingQueryKeys.detail(listingId)
    : threadId ? communityQueryKeys.thread(threadId)
      : shopId ? sellerQueryKeys.shop(shopId)
        : ['breadcrumb-resource'];

  // Chỉ theo dõi cache: trang và header vẫn chịu trách nhiệm tải dữ liệu.
  const readCategories = () => queryClient.getQueryData<CategoryOption[]>(listingQueryKeys.categories);
  const readResource = () => queryClient.getQueryData<BreadcrumbResource | null>(resourceKey);
  const categories = useSyncExternalStore(subscribe, readCategories, readCategories) ?? [];
  const resource = useSyncExternalStore(subscribe, readResource, readResource);
  const items: BreadcrumbItem[] = [{ label: 'Trang chủ', href: '/' }];

  if (pathname === '/listings' || listingId) {
    items.push({ label: 'Tin đăng', href: '/listings' });
    const params = new URLSearchParams(search);
    const slug = listingId ? resource?.category?.slug : params.get('categorySlug') ?? params.get('category');
    const path = slug ? findCategoryPath(categories, slug) : [];
    const categoryPath = path.length ? path : resource?.category ? [resource.category] : [];
    items.push(...categoryPath.map((category) => ({
      label: category.name,
      href: `/listings?categorySlug=${encodeURIComponent(category.slug)}`,
    })));
    if (listingId) {
      items.push({ label: resource?.title ?? 'Chi tiết tin đăng' });
    }
  } else if (threadId) {
    items.push({ label: 'Cộng đồng', href: '/community' }, { label: resource?.title ?? 'Bài viết' });
  } else if (shopId) {
    items.push({ label: 'Cửa hàng', href: '/shops' }, { label: resource?.shopName ?? 'Gian hàng' });
  } else if (PAGE_LABELS[pathname]) {
    items.push({ label: PAGE_LABELS[pathname] });
  } else {
    return null;
  }

  return <BreadcrumbBar items={items} />;
}
