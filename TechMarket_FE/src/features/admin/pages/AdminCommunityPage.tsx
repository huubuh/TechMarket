import { useMemo, useState } from "react";
import Link from "@/components/ui/Link";
import {
  Eye,
  EyeOff,
  Hash,
  Loader2,
  MessageCircle,
  Pin,
  Search,
} from "lucide-react";
import {
  Button,
  Input,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import type { ForumThreadItem } from "../types";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

type VisibilityFilter = "ALL" | "VISIBLE" | "HIDDEN";

// Trang kiểm duyệt cộng đồng cho Admin: lọc theo chuyên mục cố định, ghim / ẩn / xóa bài viết
export default function AdminCommunityPage() {
  const {
    channels,
    threads,
    loadingForum,
    handleDeleteThread,
    handleTogglePinThread,
    handleToggleHideThread,
  } = useAdminWorkspace();

  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("ALL");
  const [postKeyword, setPostKeyword] = useState("");

  // Đếm tổng bài viết (gồm cả bài ẩn) theo từng chuyên mục để hiển thị trên dải chip lọc
  const channelCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const thread of threads) {
      if (thread.channelId) {
        map.set(thread.channelId, (map.get(thread.channelId) ?? 0) + 1);
      }
    }
    return map;
  }, [threads]);

  const hiddenCount = useMemo(
    () => threads.filter((t) => Boolean(t.isHidden)).length,
    [threads],
  );

  // Lọc danh sách bài viết theo chuyên mục, trạng thái hiển thị và từ khóa
  const filteredThreads = useMemo(() => {
    const kw = postKeyword.trim().toLowerCase();
    return threads.filter((thread) => {
      if (channelFilter !== "ALL" && thread.channelId !== channelFilter) {
        return false;
      }
      if (visibilityFilter === "VISIBLE" && thread.isHidden) {
        return false;
      }
      if (visibilityFilter === "HIDDEN" && !thread.isHidden) {
        return false;
      }
      if (!kw) return true;
      return (
        thread.title.toLowerCase().includes(kw) ||
        thread.authorFullName.toLowerCase().includes(kw) ||
        thread.channelName.toLowerCase().includes(kw)
      );
    });
  }, [threads, channelFilter, visibilityFilter, postKeyword]);

  const threadColumns: TableColumnsType<ForumThreadItem> = [
    {
      title: "Bài viết",
      dataIndex: "title",
      key: "title",
      render: (title: string, thread) => (
        <div className="max-w-md space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {thread.isHidden && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
                <EyeOff className="h-3 w-3" />
                Đã ẩn
              </span>
            )}
            {thread.isPinned && !thread.isHidden && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                <Pin className="h-3 w-3" />
                Ghim
              </span>
            )}
            <span
              className={`line-clamp-1 font-semibold ${
                thread.isHidden ? "text-slate-400 line-through" : "text-slate-900"
              }`}
            >
              {title}
            </span>
          </div>
          <p className="text-xs text-slate-500">{thread.channelName}</p>
        </div>
      ),
    },
    {
      title: "Tác giả",
      dataIndex: "authorFullName",
      key: "authorFullName",
    },
    {
      title: "Tương tác",
      key: "counts",
      render: (_value, thread) => (
        <span className="text-xs text-slate-600">
          {thread.likeCount || 0} hữu ích • {thread.commentCount || 0} bình luận •{" "}
          {thread.viewCount || 0} xem
        </span>
      ),
    },
    {
      title: "Ngày đăng",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt: string) =>
        new Date(createdAt).toLocaleDateString("vi-VN"),
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_value, thread) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link
            href={`/community/thread/${thread.id}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
          >
            Xem
          </Link>
          <Button
            size="small"
            disabled={Boolean(thread.isHidden)}
            title={
              thread.isHidden
                ? "Cần hiện bài viết trước khi ghim"
                : undefined
            }
            onClick={() => handleTogglePinThread(thread.id)}
          >
            {thread.isPinned ? "Bỏ ghim" : "Ghim"}
          </Button>
          <Button
            size="small"
            onClick={() => handleToggleHideThread(thread.id)}
            icon={
              thread.isHidden ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )
            }
          >
            {thread.isHidden ? "Hiện" : "Ẩn"}
          </Button>
          <Button
            danger
            type="primary"
            size="small"
            onClick={() => handleDeleteThread(thread.id)}
          >
            Xóa
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="admin-panel min-w-0 space-y-5 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <MessageCircle className="h-5 w-5 text-slate-700" />
          <span>Kiểm duyệt cộng đồng</span>
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Ghim bài viết hữu ích lên đầu chuyên mục, ẩn tạm hoặc xóa bài viết vi phạm tiêu chuẩn cộng đồng.
        </p>
      </div>

      {/* Dải chip lọc chuyên mục cố định gọn gàng */}
      <div className="flex flex-wrap items-center gap-2 border-y border-slate-100 py-3">
        <button
          type="button"
          onClick={() => setChannelFilter("ALL")}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
            channelFilter === "ALL"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          <Hash className="h-3.5 w-3.5 opacity-70" />
          <span>Tất cả chuyên mục</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] ${
              channelFilter === "ALL"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {threads.length}
          </span>
        </button>

        {channels.map((chan) => {
          const isActive = channelFilter === chan.id;
          const count = channelCounts.get(chan.id) ?? 0;
          return (
            <button
              key={chan.id}
              type="button"
              onClick={() => setChannelFilter(chan.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span>{chan.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Thanh lọc trạng thái hiển thị + ô tìm kiếm */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Bài viết ({filteredThreads.length})
            </h3>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              {(
                [
                  { key: "ALL", label: "Tất cả" },
                  { key: "VISIBLE", label: "Đang hiển thị" },
                  { key: "HIDDEN", label: `Đã ẩn (${hiddenCount})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setVisibilityFilter(opt.key)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    visibilityFilter === opt.key
                      ? "bg-white font-semibold text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full sm:w-72">
            <Input
              allowClear
              prefix={<Search className="h-4 w-4 text-slate-400" />}
              placeholder="Tìm tiêu đề hoặc tác giả..."
              value={postKeyword}
              onChange={(e) => setPostKeyword(e.target.value)}
            />
          </div>
        </div>

        {loadingForum ? (
          <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-slate-600" />
            Đang tải danh sách bài viết cộng đồng...
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs font-medium text-slate-400">
            Không tìm thấy bài viết nào phù hợp.
          </div>
        ) : (
          <Table<ForumThreadItem>
            rowKey="id"
            size="middle"
            pagination={{ pageSize: 15 }}
            scroll={{ x: "max-content" }}
            columns={threadColumns}
            dataSource={filteredThreads}
          />
        )}
      </div>
    </div>
  );
}
