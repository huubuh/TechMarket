import Link from "@/components/ui/Link";
import { MessageCircle, PlusCircle, Hash, Loader2 } from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Select,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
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
    handleCreateBoxChannel,
  } = useAdminWorkspace();

  const threadColumns: TableColumnsType<ForumThreadItem> = [
    {
      title: "Tiêu đề thớt",
      dataIndex: "title",
      key: "title",
      render: (title: string, thread) => (
        <div className="flex max-w-sm items-center gap-1.5">
          <span className="shrink-0 rounded bg-cyan-100 px-2 py-0.5 text-xs font-semibold text-cyan-800">
            {thread.prefix || "[Tư vấn]"}
          </span>
          <span className="font-semibold line-clamp-1 text-slate-900">
            {title}
          </span>
        </div>
      ),
    },
    {
      title: "Thớt thủ",
      dataIndex: "authorFullName",
      key: "authorFullName",
    },
    {
      title: "Xem / Trả lời",
      key: "counts",
      render: (_value, thread) => (
        <span className="font-mono text-slate-700">
          {thread.viewCount || 0} lượt xem • {thread.commentCount || 0} trả lời
        </span>
      ),
    },
    {
      title: "Ngày lập",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt: string) =>
        new Date(createdAt).toLocaleDateString("vi-VN"),
    },
    {
      title: "Xử lý Admin",
      key: "actions",
      align: "right",
      render: (_value, thread) => (
        <div className="flex items-center justify-end gap-2">
          <Link
            href={`/community/thread/${thread.id}`}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Xem thớt
          </Link>
          <Button
            danger
            type="primary"
            size="small"
            onClick={() => handleDeleteThread(thread.id)}
          >
            Xóa thớt vi phạm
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
              <MessageCircle className="w-5 h-5 text-cyan-600" />
              <span>Quản lý cộng đồng</span>
            </h2>
          </div>

          <Button
            type="primary"
            onClick={() => setShowChannelModal(true)}
            className="shrink-0"
            icon={<PlusCircle className="w-4 h-4" />}
          >
            Tạo chuyên mục
          </Button>
        </div>

        {/* Channels Summary */}
        <div className="flex flex-wrap gap-2">
          {channels.map((chan) => (
            <div
              key={chan.id}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-2"
            >
              <Hash className="w-3.5 h-3.5 text-cyan-600" />
              <span>{chan.name}</span>
            </div>
          ))}
        </div>

        {/* Threads Moderation Table */}
        {loadingForum ? (
          <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-center text-slate-500">
            <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải
            danh sách thớt diễn đàn...
          </div>
        ) : threads.length === 0 ? (
          <div className="p-8 text-xs font-bold text-center text-slate-400">
            Hiện không có thớt nào.
          </div>
        ) : (
          <Table<ForumThreadItem>
            rowKey="id"
            size="middle"
            pagination={false}
            scroll={{ x: "max-content" }}
            columns={threadColumns}
            dataSource={threads}
          />
        )}
      </div>
      {showChannelModal && (
        <Modal
          open
          title={
            <span className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <PlusCircle className="w-5 h-5 text-cyan-700" />
              Tạo chuyên mục
            </span>
          }
          onCancel={() => setShowChannelModal(false)}
          footer={null}
          width={448}
          centered
        >
          <form
            onSubmit={handleCreateBoxChannel}
            className="pt-2 space-y-4 text-sm"
          >
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Chủ đề phân loại *
              </label>
              <Select
                className="w-full"
                value={newBoxCategory}
                onChange={(category: string) => setNewBoxCategory(category)}
                options={[
                  { value: "BUILD PC & TƯ VẤN", label: "BUILD PC & TƯ VẤN" },
                  { value: "GAMING GEAR", label: "GAMING GEAR & PHÍM CƠ" },
                  { value: "THỜI NGHỆ MUA BÁN", label: "THỜI NGHỆ MUA BÁN" },
                  { value: "THẢO LUẬN CHUNG", label: "THẢO LUẬN CHUNG" },
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Tên Box Diễn Đàn (VD: f68 - Máy Tính)*
              </label>
              <Input
                required
                placeholder="VD: f68 - Máy Tính Để Bàn..."
                value={newBoxName}
                onChange={(e) => setNewBoxName(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Mô tả Box
              </label>
              <Input.TextArea
                rows={3}
                placeholder="Mô tả mục đích box..."
                value={newBoxDesc}
                onChange={(e) => setNewBoxDesc(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                htmlType="button"
                onClick={() => setShowChannelModal(false)}
              >
                Hủy bỏ
              </Button>
              <Button type="primary" htmlType="submit" loading={creatingBox}>
                {creatingBox ? "Đang tạo..." : "Tạo Box ngay"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
