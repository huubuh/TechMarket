import { useMemo, useState } from "react";
import Link from "@/components/ui/Link";
import {
  Hash,
  Loader2,
  MessageCircle,
  Pencil,
  Pin,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import type { ChannelItem, ForumThreadItem } from "../types";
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
    creatingBox,
    updatingBox,
    handleDeleteThread,
    handleTogglePinThread,
    handleDeleteChannel,
    handleCreateBoxChannel,
    handleUpdateBoxChannel,
  } = useAdminWorkspace();

  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [postKeyword, setPostKeyword] = useState("");
  const [editingChannel, setEditingChannel] = useState<ChannelItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const openCreateModal = () => {
    setNewBoxName("");
    setNewBoxDesc("");
    setShowChannelModal(true);
  };

  const openEditModal = (channel: ChannelItem) => {
    setEditingChannel(channel);
    setEditName(channel.name);
    setEditDesc(channel.description ?? "");
  };

  const closeEditModal = () => {
    if (updatingBox) return;
    setEditingChannel(null);
    setEditName("");
    setEditDesc("");
  };

  const submitEditChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChannel) return;
    const ok = await handleUpdateBoxChannel(editingChannel.id, editName, editDesc);
    if (ok) {
      setEditingChannel(null);
      setEditName("");
      setEditDesc("");
    }
  };

  const filteredThreads = useMemo(() => {
    const kw = postKeyword.trim().toLowerCase();
    return threads.filter((thread) => {
      if (channelFilter !== "ALL" && thread.channelId !== channelFilter) {
        return false;
      }
      if (!kw) return true;
      return (
        thread.title.toLowerCase().includes(kw) ||
        thread.authorFullName.toLowerCase().includes(kw) ||
        thread.channelName.toLowerCase().includes(kw)
      );
    });
  }, [threads, channelFilter, postKeyword]);

  const threadColumns: TableColumnsType<ForumThreadItem> = [
    {
      title: "Bài viết",
      dataIndex: "title",
      key: "title",
      render: (title: string, thread) => (
        <div className="max-w-md space-y-1">
          <div className="flex items-center gap-1.5">
            {thread.isPinned && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                <Pin className="h-3 w-3" />
                Ghim
              </span>
            )}
            <span className="line-clamp-1 font-semibold text-slate-900">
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
        <div className="flex items-center justify-end gap-2">
          <Link
            href={`/community/thread/${thread.id}`}
            target="_blank"
            rel="noreferrer"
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
              Tạo, chỉnh sửa chuyên mục thảo luận, ghim bài nổi bật và xử lý bài viết vi phạm.
            </p>
          </div>

          <Button
            type="primary"
            onClick={openCreateModal}
            className="shrink-0"
            icon={<PlusCircle className="h-4 w-4" />}
          >
            Tạo chuyên mục
          </Button>
        </div>

        {/* Danh sách chuyên mục dạng card dễ quản lý */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Chuyên mục cộng đồng ({channels.length})
            </h3>
            {channelFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => setChannelFilter("ALL")}
                className="text-xs font-medium text-cyan-700 hover:underline"
              >
                Xem tất cả bài viết ({threads.length})
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <button
              type="button"
              onClick={() => setChannelFilter("ALL")}
              className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                channelFilter === "ALL"
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                  : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <Hash className="h-4 w-4 opacity-70" />
                  Tất cả chuyên mục
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    channelFilter === "ALL"
                      ? "bg-white/15 text-white"
                      : "bg-slate-200/80 text-slate-700"
                  }`}
                >
                  {threads.length} bài
                </span>
              </div>
              <p
                className={`mt-1.5 line-clamp-2 text-xs ${
                  channelFilter === "ALL" ? "text-slate-300" : "text-slate-500"
                }`}
              >
                Hiển thị toàn bộ bài viết đang có trong cộng đồng.
              </p>
            </button>

            {channels.map((chan) => {
              const isActive = channelFilter === chan.id;
              const postCount = chan.postCount ?? 0;
              return (
                <div
                  key={chan.id}
                  onClick={() => setChannelFilter(chan.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setChannelFilter(chan.id);
                    }
                  }}
                  className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition ${
                    isActive
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Hash
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-slate-300" : "text-slate-400"
                          }`}
                        />
                        <span className="truncate text-sm font-semibold">
                          {chan.name}
                        </span>
                      </div>
                      <p
                        className={`mt-1 line-clamp-2 text-xs ${
                          isActive ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {chan.description || "Chưa có mô tả cho chuyên mục này."}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        isActive
                          ? "bg-white/15 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {postCount} bài
                    </span>
                  </div>

                  <div
                    className={`mt-3 flex items-center justify-end gap-1.5 border-t pt-2.5 ${
                      isActive ? "border-white/15" : "border-slate-100"
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEditModal(chan)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                        isActive
                          ? "bg-white/10 text-white hover:bg-white/20"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <Pencil className="h-3 w-3" />
                      Sửa
                    </button>

                    {postCount === 0 ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteChannel(chan.id, chan.name)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                          isActive
                            ? "bg-red-500/20 text-red-100 hover:bg-red-500/35"
                            : "bg-red-50 text-red-600 hover:bg-red-100"
                        }`}
                      >
                        <Trash2 className="h-3 w-3" />
                        Xóa
                      </button>
                    ) : (
                      <span
                        title="Chỉ xóa được chuyên mục chưa có bài viết"
                        className={`inline-flex cursor-not-allowed items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium opacity-50 ${
                          isActive
                            ? "bg-white/10 text-slate-300"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        <Trash2 className="h-3 w-3" />
                        Xóa
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tìm kiếm + Bảng bài viết */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Bài viết kiểm duyệt ({filteredThreads.length})
            </h3>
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

      {/* Modal tạo chuyên mục mới (chỉ Tên + Mô tả) */}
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
            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700">
                Tên chuyên mục *
              </label>
              <Input
                required
                autoFocus
                maxLength={100}
                placeholder="VD: Góc chia sẻ cấu hình & Benchmark"
                value={newBoxName}
                onChange={(e) => setNewBoxName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700">
                Mô tả chuyên mục
              </label>
              <Input.TextArea
                rows={3}
                maxLength={300}
                showCount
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

      {/* Modal chỉnh sửa chuyên mục */}
      {editingChannel && (
        <Modal
          open
          title={
            <span className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Pencil className="h-4 w-4 text-slate-700" />
              Chỉnh sửa chuyên mục
            </span>
          }
          onCancel={closeEditModal}
          footer={null}
          width={460}
          centered
        >
          <form onSubmit={submitEditChannel} className="space-y-4 pt-2 text-sm">
            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700">
                Tên chuyên mục *
              </label>
              <Input
                required
                autoFocus
                maxLength={100}
                placeholder="Nhập tên chuyên mục..."
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700">
                Mô tả chuyên mục
              </label>
              <Input.TextArea
                rows={3}
                maxLength={300}
                showCount
                placeholder="Mô tả ngắn gọn nội dung thảo luận..."
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button htmlType="button" disabled={updatingBox} onClick={closeEditModal}>
                Hủy
              </Button>
              <Button type="primary" htmlType="submit" loading={updatingBox}>
                {updatingBox ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
