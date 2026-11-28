import { useState } from "react";
import Link from "@/components/ui/Link";
import { MessageCircle, PlusCircle, Hash, Loader2, Pin, Trash2 } from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Select,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import { CHANNEL_CATEGORY_OPTIONS } from "@/features/community/types";
import type { ForumThreadItem } from "../types";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

export default function AdminCommunityPage() {
  const {
    channels,
    threads,
    loadingForum,
    showChannelModal,
    setShowChannelModal,
    newBoxName,
    setNewBoxName,
    newBoxDesc,
    setNewBoxDesc,
    newBoxCategory,
    setNewBoxCategory,
    creatingBox,
    handleDeleteThread,
    handleTogglePinThread,
    handleDeleteChannel,
    handleCreateBoxChannel,
  } = useAdminWorkspace();

  const [channelFilter, setChannelFilter] = useState<string>("ALL");

  const filteredThreads =
    channelFilter === "ALL"
      ? threads
      : threads.filter((thread) => thread.channelId === channelFilter);

  const threadColumns: TableColumnsType<ForumThreadItem> = [
    {
      title: "Bài viết",
      dataIndex: "title",
      key: "title",
      render: (title: string, thread) => (
        <div className="space-y-1 max-w-md">
          <div className="flex items-center gap-1.5">
            {thread.isPinned && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                <Pin className="h-3 w-3" />
                Ghim
              </span>
            )}
            <span className="font-semibold line-clamp-1 text-slate-900">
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
          {thread.likeCount || 0} hữu ích • {thread.commentCount || 0} bình luận • {thread.viewCount || 0} xem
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
        <div className="flex items-center justify-end gap-2">
          <Link
            href={`/community/thread/${thread.id}`}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Xem
          </Link>
          <Button
            size="small"
            onClick={() => handleTogglePinThread(thread.id)}
          >
            {thread.isPinned ? "Bỏ ghim" : "Ghim"}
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
    <>
      <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MessageCircle className="h-5 w-5 text-slate-700" />
              <span>Quản lý cộng đồng</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Quản lý chuyên mục thảo luận, ghim bài nổi bật và xử lý bài viết vi phạm.
            </p>
          </div>

          <Button
            type="primary"
            onClick={() => setShowChannelModal(true)}
            className="shrink-0"
            icon={<PlusCircle className="h-4 w-4" />}
          >
            Tạo chuyên mục
          </Button>
        </div>

        {/* Channels Summary & Filter */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChannelFilter("ALL")}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              channelFilter === "ALL"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400"
            }`}
          >
            Tất cả ({threads.length})
          </button>

          {channels.map((chan) => {
            const isActive = channelFilter === chan.id;
            const postCount = chan.postCount ?? 0;
            return (
              <div
                key={chan.id}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setChannelFilter(chan.id)}
                  className="flex items-center gap-1.5"
                >
                  <Hash className={`h-3.5 w-3.5 ${isActive ? "text-slate-300" : "text-slate-500"}`} />
                  <span>{chan.name}</span>
                  <span className={isActive ? "text-slate-300" : "text-slate-400"}>({postCount})</span>
                </button>
                {postCount === 0 && (
                  <button
                    type="button"
                    title="Xóa chuyên mục trống"
                    onClick={() => handleDeleteChannel(chan.id, chan.name)}
                    className={`ml-1 rounded p-0.5 transition ${
                      isActive ? "hover:bg-white/20 text-slate-200" : "hover:bg-red-50 text-slate-400 hover:text-red-600"
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Posts Moderation Table */}
        {loadingForum ? (
          <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-slate-600" />
            Đang tải danh sách bài viết cộng đồng...
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="p-8 text-center text-xs font-medium text-slate-400">
            Chưa có bài viết nào trong chuyên mục này.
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

      {showChannelModal && (
        <Modal
          open
          title={
            <span className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <PlusCircle className="h-5 w-5 text-slate-700" />
              Tạo chuyên mục cộng đồng
            </span>
          }
          onCancel={() => setShowChannelModal(false)}
          footer={null}
          width={460}
          centered
        >
          <form onSubmit={handleCreateBoxChannel} className="space-y-4 pt-2 text-sm">
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Nhóm chủ đề *
              </label>
              <Select
                className="w-full"
                value={newBoxCategory}
                onChange={(category: string) => setNewBoxCategory(category)}
                options={CHANNEL_CATEGORY_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))}
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Tên chuyên mục *
              </label>
              <Input
                required
                placeholder="VD: Góc chia sẻ cấu hình & Benchmark"
                value={newBoxName}
                onChange={(e) => setNewBoxName(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Mô tả chuyên mục
              </label>
              <Input.TextArea
                rows={3}
                placeholder="Mô tả ngắn gọn nội dung thảo luận của chuyên mục..."
                value={newBoxDesc}
                onChange={(e) => setNewBoxDesc(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button htmlType="button" onClick={() => setShowChannelModal(false)}>
                Hủy
              </Button>
              <Button type="primary" htmlType="submit" loading={creatingBox}>
                {creatingBox ? "Đang tạo..." : "Tạo chuyên mục"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
