import { useEffect, useState } from 'react';
import { ChevronDown, Image as ImageIcon, UserRound, Video } from 'lucide-react';
import Link from '@/components/ui/Link';
import ChatAvatar from '@/features/chat/components/ChatAvatar';
import type { ChatAttachment, Conversation } from '@/features/chat/types';
import { formatPrice } from '@/features/chat/utils/chatFormatters';

interface ConversationDetailsProps {
  conversation: Conversation | null;
  mediaAttachments: ChatAttachment[];
  visible: boolean;
}

export default function ConversationDetails({
  conversation,
  mediaAttachments,
  visible,
}: ConversationDetailsProps) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const partner = conversation?.partner;
  const listing = conversation?.listing;
  const partnerProfileUrl = partner?.profileUrl;

  useEffect(() => {
    setMediaOpen(false);
  }, [conversation?.id]);

  return (
    <aside className={`${visible ? 'md:block' : 'md:hidden'} hidden min-h-0 overflow-y-auto bg-transparent`}>
      {conversation && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5 text-center shadow-sm">
            {partnerProfileUrl ? (
              <Link
                href={partnerProfileUrl}
                aria-label={`Xem trang của ${partner?.fullName || 'người dùng'}`}
                className="mx-auto block w-fit rounded-full transition hover:opacity-80"
              >
                <ChatAvatar name={partner?.fullName} image={partner?.avatarUrl} />
              </Link>
            ) : (
              <div className="mx-auto w-fit">
                <ChatAvatar name={partner?.fullName} image={partner?.avatarUrl} />
              </div>
            )}
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              {partner?.fullName || 'Người dùng'}
            </h2>
            {partnerProfileUrl && (
              <Link
                href={partnerProfileUrl}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-200"
              >
                <UserRound className="h-3.5 w-3.5" /> Xem trang
              </Link>
            )}
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className={`flex items-center justify-between ${mediaOpen ? 'mb-3' : ''}`}>
              <h3 className="text-sm font-semibold text-slate-900">Ảnh &amp; video</h3>
              <button
                type="button"
                onClick={() => setMediaOpen((open) => !open)}
                aria-expanded={mediaOpen}
                aria-controls="conversation-media"
                aria-label={mediaOpen ? 'Thu gọn ảnh và video' : `Mở ảnh và video (${mediaAttachments.length} tệp)`}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${mediaOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {mediaOpen && (
              <div id="conversation-media">
                {mediaAttachments.length === 0 ? (
                  <p className="text-xs text-slate-400">Chưa có ảnh hoặc video trong cuộc trò chuyện.</p>
                ) : (
                  <div className="grid max-h-36 grid-cols-3 gap-2 overflow-y-auto">
                    {mediaAttachments.map((attachment) => {
                      const isVideo = attachment.mimeType.startsWith('video/');
                      return (
                        <a
                          key={attachment.id ?? attachment.url}
                          href={attachment.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                          aria-label={`Mở ${attachment.originalName}`}
                        >
                          {isVideo ? (
                            <video src={attachment.url} muted preload="metadata" className="h-full w-full object-cover" />
                          ) : (
                            <img src={attachment.url} alt={attachment.originalName} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                          )}
                          {isVideo && (
                            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/20 text-white">
                              <Video className="h-5 w-5" />
                            </span>
                          )}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {listing && (
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900">Tin đang trao đổi</h3>
              <Link href={`/listings/${listing.id}`} className="mt-3 block overflow-hidden">
                <div className="h-32 bg-slate-100">
                  {listing.primaryImageUrl ? (
                    <img src={listing.primaryImageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="m-auto h-8 w-8 translate-y-12 text-slate-300" />
                  )}
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 text-xs font-medium text-slate-800">{listing.title}</p>
                  <p className="tm-price mt-1 text-sm font-semibold">{formatPrice(listing.price)}</p>
                </div>
              </Link>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
