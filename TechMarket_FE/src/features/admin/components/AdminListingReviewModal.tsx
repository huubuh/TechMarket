import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Input, Modal, Tabs } from "@/components/ui/antd";
import { useAuthStore } from "@/features/auth/authStore";
import ListingContentPreview from "@/features/listing/components/ListingContentPreview";
import ListingStatusBadge from "@/features/listing/components/ListingStatusBadge";
import { listingApi } from "@/features/listing/services/listingApi";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import {
  flattenCategories,
  type CategoryOption,
} from "@/features/listing/types";
import { formatPrice } from "@/lib/format";
import {
  useAdminListingReview,
  type AdminListingAction,
} from "../hooks/useAdminListingReview";

export default function AdminListingReviewModal({
  listingId,
  onClose,
}: {
  listingId: string;
  onClose: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const { detailQuery, mutation, staleReview, acknowledgeReview } =
    useAdminListingReview(listingId);
  const [action, setAction] = useState<AdminListingAction | null>(null);
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");
  const [reviewSnapshot, setReviewSnapshot] = useState<string | null>(null);
  const categoriesQuery = useQuery({
    queryKey: listingQueryKeys.categories,
    queryFn: async () =>
      (await listingApi.getCategories<CategoryOption[]>()).data,
  });
  const detail = detailQuery.data;
  const categories = flattenCategories(categoriesQuery.data ?? []);
  const candidateCategory = categories.find(
    (category) =>
      category.id ===
      (detail?.pendingContent?.categoryId ?? detail?.category?.id),
  );
  const publishedCategory = categories.find(
    (category) => category.id === detail?.category?.id,
  );
  const canReview = Boolean(
    detail?.reviewId &&
    (detail.status === "MODERATION" || detail.pendingStatus === "MODERATION"),
  );
  const isOwnListing = detail?.seller.id === user?.id;
  const disabled = mutation.isPending || detailQuery.isFetching || staleReview;
  const startAction = (nextAction: AdminListingAction) => {
    mutation.reset();
    setValidationError("");
    setReason("");
    setReviewSnapshot(detail?.reviewId ?? null);
    setAction(nextAction);
  };
  const confirm = async () => {
    if (!action || !detail || disabled) return;
    if (
      action !== "approve" &&
      (!reason.trim() || reason.trim().length > 500)
    ) {
      setValidationError("Vui lòng nhập lý do từ 1 đến 500 ký tự.");
      return;
    }
    try {
      await mutation.mutateAsync({ action, reason, reviewId: reviewSnapshot });
      setAction(null);
    } catch {
      /* Hiển thị lỗi API và giữ nội dung lý do. */
    }
  };
  return (
    <Modal
      open
      centered
      footer={null}
      width={760}
      styles={{ body: { maxHeight: "75vh", overflowY: "auto" } }}
      title="Chi tiết và xử lý tin đăng"
      onCancel={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      {detailQuery.isPending ? (
        <p role="status">Đang tải tin…</p>
      ) : detailQuery.isError ? (
        <div role="alert">
          <p className="text-status-danger-strong">
            {detailQuery.error.message}
          </p>
          <Button onClick={() => void detailQuery.refetch()}>Thử lại</Button>
        </div>
      ) : (
        detail && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <ListingStatusBadge status={detail.status} />
              {detail.pendingStatus && (
                <ListingStatusBadge status={detail.pendingStatus} revision />
              )}
            </div>
            <div className="text-sm text-slate-600">
              <p>
                Người đăng: {detail.seller.fullName || detail.seller.id} ·{" "}
                {detail.listingScope === "SHOP" ? "Cửa hàng" : "Cá nhân"}
              </p>
              <p className="mt-1">
                Giá:{" "}
                {detail.price == null ? "Chưa nhập" : formatPrice(detail.price)}{" "}
                · Tồn kho: {detail.quantity}
              </p>
            </div>
            {detail.reviewReason && (
              <p className="text-sm break-words whitespace-pre-wrap text-status-danger-strong">
                {detail.reviewedBy ? "Lý do xử lý" : "Hệ thống gắn cờ"}:{" "}
                {detail.reviewReason}
              </p>
            )}
            {detail.adminRestricted && (
              <p className="text-sm text-status-warning-strong">
                Tin đang bị admin hạn chế; cần duyệt lại để gỡ hạn chế.
              </p>
            )}
            {staleReview && (
              <div
                role="alert"
                className="p-3 space-y-2 text-sm rounded-xl bg-status-warning-soft text-status-warning-strong"
              >
                <p>
                  Yêu cầu duyệt đã thay đổi. Nội dung mới được tải lại; hãy xem
                  lại trước khi xử lý.
                </p>
                <Button
                  disabled={detailQuery.isFetching}
                  onClick={() => {
                    setAction(null);
                    acknowledgeReview();
                  }}
                >
                  Đã xem lại nội dung mới
                </Button>
              </div>
            )}
            {mutation.isError && !action && (
              <p role="alert" className="text-sm text-status-danger-strong">
                {mutation.error.message}
              </p>
            )}
            {mutation.isSuccess && (
              <p role="status" className="text-sm text-status-success-strong">
                Đã xử lý tin thành công.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {canReview && (
                <>
                  <Button
                    type="primary"
                    disabled={disabled || isOwnListing}
                    onClick={() => startAction("approve")}
                  >
                    Duyệt tin
                  </Button>
                  <Button
                    danger
                    disabled={disabled || isOwnListing}
                    onClick={() => startAction("reject")}
                  >
                    Từ chối
                  </Button>
                </>
              )}
              {!["ARCHIVED", "ADMIN_HIDDEN", "DRAFT", "REJECTED"].includes(
                detail.status,
              ) && (
                <Button
                  danger
                  disabled={disabled}
                  onClick={() => startAction("hide")}
                >
                  Ẩn vi phạm
                </Button>
              )}
            </div>
            {isOwnListing && canReview && (
              <p className="text-sm text-slate-500">
                Bạn không thể tự duyệt hoặc từ chối tin của mình.
              </p>
            )}
            <Tabs
              items={[
                {
                  key: "content",
                  label: detail.pendingContent
                    ? "Bản sửa gửi duyệt"
                    : "Nội dung tin",
                  children: (
                    <ListingContentPreview
                      content={
                        detail.pendingContent ?? {
                          ...detail,
                          categoryId: detail.category?.id,
                        }
                      }
                      categoryName={
                        candidateCategory?.name ??
                        (!detail.pendingContent
                          ? detail.category?.name
                          : undefined)
                      }
                      fields={candidateCategory?.specTemplate?.fields}
                    />
                  ),
                },
                ...(detail.pendingContent
                  ? [
                      {
                        key: "published",
                        label: "Bản đã duyệt",
                        children: (
                          <ListingContentPreview
                            content={{
                              ...detail,
                              categoryId: detail.category?.id,
                            }}
                            categoryName={detail.category?.name}
                            fields={publishedCategory?.specTemplate?.fields}
                          />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        )
      )}
      <Modal
        open={Boolean(action)}
        title={
          action === "approve"
            ? "Duyệt tin đăng?"
            : action === "reject"
              ? "Từ chối tin đăng"
              : "Ẩn tin vi phạm"
        }
        okText={
          action === "approve"
            ? "Duyệt tin"
            : action === "reject"
              ? "Từ chối"
              : "Ẩn vi phạm"
        }
        cancelText="Hủy"
        confirmLoading={mutation.isPending}
        okButtonProps={{ disabled, danger: action !== "approve" }}
        cancelButtonProps={{ disabled: mutation.isPending }}
        onCancel={() => {
          if (!mutation.isPending) setAction(null);
        }}
        onOk={() => void confirm()}
      >
        {action === "approve" ? (
          <p>
            Nội dung vừa xem sẽ được duyệt. Giá và tồn kho hiện tại được giữ
            nguyên.
          </p>
        ) : (
          <div className="space-y-2">
            <label
              htmlFor="listing-review-reason"
              className="text-sm font-medium"
            >
              Lý do {action === "reject" ? "từ chối" : "ẩn tin"} *
            </label>
            <Input.TextArea
              id="listing-review-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setValidationError("");
              }}
              maxLength={500}
              showCount
              rows={4}
            />
            {action === "hide" && (
              <p className="text-sm text-slate-500">
                Người đăng phải gửi duyệt lại.
              </p>
            )}
          </div>
        )}
        {validationError && (
          <p role="alert" className="mt-3 text-status-danger-strong">
            {validationError}
          </p>
        )}
        {mutation.isError && (
          <p role="alert" className="mt-3 text-status-danger-strong">
            {staleReview
              ? "Yêu cầu duyệt đã thay đổi. Đóng hộp thoại và xem lại nội dung mới."
              : mutation.error.message}
          </p>
        )}
      </Modal>
    </Modal>
  );
}
