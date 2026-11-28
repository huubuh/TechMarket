import { createElement, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Input, Modal, message } from "@/components/ui/antd";
import { useAuthStore } from "@/features/auth/authStore";
import { normalizeUserRole } from "@/features/auth/types";
import { authApi } from "@/features/auth/services/authApi";
import { adminApi } from "../services/adminApi";
import { communityApi } from "@/features/community/services/communityApi";
import { communityQueryKeys } from "@/features/community/queryKeys";
import type {
  AdminAccessState,
  AdminStats,
  OverviewPeriod,
  ChannelItem,
  ForumThreadItem,
  ReportItem,
  SellerRequestItem,
  UserAdmin,
} from "../types";
import { getErrorMessage } from "../utils/adminError";
import { adminQueryKeys } from "../queryKeys";
import { listingQueryKeys } from "@/features/listing/queryKeys";

export function useAdminDashboard() {
  const authUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [overviewDays, setOverviewDays] = useState<OverviewPeriod>(7);

  const [activeTab, setActiveTab] = useState<
    "users" | "sellers" | "reports" | "forum" | "categories"
  >("users");
  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [sellerStatusFilter, setSellerStatusFilter] = useState("PENDING");
  const [appliedSellerStatus, setAppliedSellerStatus] = useState("PENDING");
  const [reportFilter, setReportFilter] = useState<"PENDING" | "DONE" | "ALL">("PENDING");
  const [selectedSellerRequestId, setSelectedSellerRequestId] = useState<
    string | null
  >(null);
  const [sellerRejectReason, setSellerRejectReason] = useState("");

  // Admin Modal Create Channel
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [newBoxName, setNewBoxName] = useState("");
  const [newBoxDesc, setNewBoxDesc] = useState("");
  const [newBoxCategory, setNewBoxCategory] = useState("BUILD_PC");

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [adminErrorState, setAdminError] = useState<string | null>(null);

  const adminProfileQuery = useQuery({
    queryKey: adminQueryKeys.verifiedRole(authUser?.id ?? "anonymous"),
    enabled: Boolean(authUser?.id),
    queryFn: async () => {
      let role = normalizeUserRole(authUser?.role);
      try {
        const response = await authApi.getProfile<{ role?: string }>();
        role = normalizeUserRole(response.data?.role) ?? role;
      } catch {
        // Retain the persisted role if profile verification is unavailable.
      }
      return role ?? null;
    },
  });
  const verifiedRole =
    adminProfileQuery.data ?? normalizeUserRole(authUser?.role) ?? null;
  const adminAccess: AdminAccessState = authUser?.id && adminProfileQuery.isPending
    ? "checking"
    : verifiedRole === "ADMIN"
      ? "allowed"
      : "denied";
  const canLoadAdminData = adminAccess === "allowed";

  const statsQuery = useQuery({
    queryKey: adminQueryKeys.stats(overviewDays),
    enabled: canLoadAdminData,
    queryFn: async () => {
      const response = await adminApi.getStats<AdminStats>(overviewDays);
      if (!response.success || !response.data) throw new Error(response.message || "Không thể tải thống kê.");
      return response.data;
    },
  });

  const usersQuery = useQuery({
    queryKey: adminQueryKeys.users(appliedKeyword),
    enabled: canLoadAdminData,
    queryFn: async () => {
      const response = await adminApi.getUsers<{ content: UserAdmin[] }>(
        appliedKeyword,
      );
      return response.success ? (response.data?.content ?? []) : [];
    },
  });
  const sellerRequestsQuery = useQuery({
    queryKey: adminQueryKeys.sellerRequests(appliedSellerStatus),
    enabled: canLoadAdminData,
    queryFn: async () => {
      const response = await adminApi.getSellerRequests<{
        content: SellerRequestItem[];
      }>(appliedSellerStatus);
      return response.success ? (response.data?.content ?? []) : [];
    },
  });
  const reportsQuery = useQuery({
    queryKey: adminQueryKeys.reports(reportFilter),
    enabled: canLoadAdminData,
    queryFn: async () => {
      const response = await adminApi.getReports<{ content: ReportItem[] }>(
        reportFilter === "ALL" ? undefined : reportFilter === "PENDING",
      );
      return response.success ? (response.data?.content ?? []) : [];
    },
  });
  const channelsQuery = useQuery({
    queryKey: adminQueryKeys.forumChannels(),
    enabled: canLoadAdminData,
    queryFn: async () => {
      const response = await communityApi.getChannels<ChannelItem[]>();
      return response.success ? (response.data ?? []) : [];
    },
  });
  const threadsQuery = useQuery({
    queryKey: adminQueryKeys.forumThreads("all"),
    enabled: canLoadAdminData,
    queryFn: async () => {
      const response = await communityApi.getPosts<{
        content: ForumThreadItem[];
      }>({ size: 50, sort: "latest" });
      return response.success ? (response.data?.content ?? []) : [];
    },
  });
  const sellerRequestDetailQuery = useQuery({
    queryKey: adminQueryKeys.sellerRequest(selectedSellerRequestId ?? "none"),
    enabled: canLoadAdminData && Boolean(selectedSellerRequestId),
    queryFn: async () => {
      const response = await adminApi.getSellerRequest<SellerRequestItem>(
        selectedSellerRequestId!,
      );
      return response.data ?? null;
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      adminApi.updateUserRole<UserAdmin>(userId, role),
    onSuccess: async (response) => {
      if (!response.success) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.users(appliedKeyword),
        }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      ]);
    },
  });
  const toggleVerificationMutation = useMutation({
    mutationFn: (userId: string) =>
      adminApi.toggleUserVerification<UserAdmin>(userId),
    onSuccess: (response) =>
      response.success
        ? Promise.all([
            queryClient.invalidateQueries({ queryKey: adminQueryKeys.users(appliedKeyword) }),
            queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
          ])
        : undefined,
  });
  const deleteUserMutation = useMutation({
    mutationFn: (userId: string) => adminApi.deleteUser(userId),
    onSuccess: async (response) => {
      if (!response.success) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.users(appliedKeyword),
        }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      ]);
    },
  });
  const approveSellerMutation = useMutation({
    mutationFn: (requestId: string) =>
      adminApi.approveSeller<SellerRequestItem>(requestId),
    onSuccess: async (response, requestId) => {
      if (!response.success) return;
      if (response.data)
        queryClient.setQueryData(
          adminQueryKeys.sellerRequest(requestId),
          response.data,
        );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.sellerRequestsRoot,
        }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.usersRoot }),
      ]);
    },
  });
  const rejectSellerMutation = useMutation({
    mutationFn: ({
      requestId,
      reason,
    }: {
      requestId: string;
      reason: string;
    }) => adminApi.rejectSeller<SellerRequestItem>(requestId, reason),
    onSuccess: async (response, { requestId }) => {
      if (!response.success) return;
      if (response.data)
        queryClient.setQueryData(
          adminQueryKeys.sellerRequest(requestId),
          response.data,
        );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.sellerRequestsRoot }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      ]);
    },
  });
  const resolveReportMutation = useMutation({
    mutationFn: ({ reportId, status }: { reportId: string; status: string }) =>
      adminApi.resolveReport<ReportItem>(reportId, status),
    onSuccess: (response) =>
      response.success
        ? Promise.all([
            queryClient.invalidateQueries({ queryKey: adminQueryKeys.reports() }),
            queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
          ])
        : undefined,
  });
  const deleteListingMutation = useMutation({
    mutationFn: ({ listingId, reason }: { listingId: string; reason: string }) => adminApi.hideListing(listingId, reason),
    onSuccess: async (response, { listingId }) => {
      if (!response.success) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'listing-detail', listingId] }),
        queryClient.invalidateQueries({ queryKey: ["seller-shop-products"] }),
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.lists }),
        queryClient.invalidateQueries({ queryKey: ["listings", "nearby"] }),
        queryClient.invalidateQueries({
          queryKey: listingQueryKeys.detail(listingId),
        }),
      ]);
    },
  });
  const deleteThreadMutation = useMutation({
    mutationFn: (threadId: string) => adminApi.deleteCommunityPost(threadId),
    onSuccess: async (response, threadId) => {
      if (!response.success) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.forumThreadsRoot,
        }),
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.forumChannels(),
        }),
        queryClient.invalidateQueries({
          queryKey: communityQueryKeys.threadsRoot,
        }),
        queryClient.invalidateQueries({
          queryKey: communityQueryKeys.channels(),
        }),
        queryClient.invalidateQueries({
          queryKey: communityQueryKeys.thread(threadId),
        }),
      ]);
    },
  });
  const togglePinThreadMutation = useMutation({
    mutationFn: (threadId: string) =>
      adminApi.togglePinCommunityPost<ForumThreadItem>(threadId),
    onSuccess: async (response, threadId) => {
      if (!response.success) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.forumThreadsRoot,
        }),
        queryClient.invalidateQueries({
          queryKey: communityQueryKeys.threadsRoot,
        }),
        queryClient.invalidateQueries({
          queryKey: communityQueryKeys.thread(threadId),
        }),
      ]);
    },
  });
  const deleteChannelMutation = useMutation({
    mutationFn: (channelId: string) => adminApi.deleteCommunityChannel(channelId),
    onSuccess: async (response) => {
      if (!response.success) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: adminQueryKeys.forumChannels(),
        }),
        queryClient.invalidateQueries({
          queryKey: communityQueryKeys.channels(),
        }),
      ]);
    },
  });
  const createChannelMutation = useMutation({
    mutationFn: (payload: {
      name: string;
      description: string;
      categoryName: string;
    }) => adminApi.createCommunityChannel<ChannelItem>(payload),
    onSuccess: (response) =>
      response.success
        ? Promise.all([
            queryClient.invalidateQueries({
              queryKey: adminQueryKeys.forumChannels(),
            }),
            queryClient.invalidateQueries({
              queryKey: communityQueryKeys.channels(),
            }),
            queryClient.invalidateQueries({
              queryKey: adminQueryKeys.forumThreadsRoot,
            }),
          ])
        : undefined,
  });
  const sellerActionLoading =
    approveSellerMutation.isPending || rejectSellerMutation.isPending;
  const creatingBox = createChannelMutation.isPending;

  const stats = statsQuery.data ?? null;
  const users = usersQuery.data ?? [];
  const sellerRequests = sellerRequestsQuery.data ?? [];
  const reports = reportsQuery.data ?? [];
  const channels = channelsQuery.data ?? [];
  const threads = threadsQuery.data ?? [];
  const loadingUsers = usersQuery.isLoading;
  const loadingSellers = sellerRequestsQuery.isLoading;
  const loadingReports = reportsQuery.isLoading;
  const loadingForum = channelsQuery.isLoading || threadsQuery.isLoading;
  const queryError = [
    adminProfileQuery.error,
    statsQuery.error,
    usersQuery.error,
    sellerRequestsQuery.error,
    reportsQuery.error,
    channelsQuery.error,
    threadsQuery.error,
    sellerRequestDetailQuery.error,
  ].find((error) => error instanceof Error);
  const adminError =
    adminErrorState ??
    (queryError instanceof Error
      ? getErrorMessage(queryError, "Không thể tải dữ liệu quản trị.")
      : null);
  const selectedSellerRequest = sellerRequestDetailQuery.data ?? null;
  const setSelectedSellerRequest = (request: SellerRequestItem | null) =>
    setSelectedSellerRequestId(request?.id ?? null);

  const setRequestError = (error: unknown, fallback: string) => {
    setAdminError((current) => current ?? getErrorMessage(error, fallback));
  };

  const loadUsers = (searchKeyword = appliedKeyword) => {
    const normalizedKeyword = searchKeyword.trim();
    setAppliedKeyword(normalizedKeyword);
    return queryClient.invalidateQueries({
      queryKey: adminQueryKeys.users(normalizedKeyword),
    });
  };

  const loadSellerRequests = (status = sellerStatusFilter) => {
    setAppliedSellerStatus(status);
    return queryClient.invalidateQueries({
      queryKey: adminQueryKeys.sellerRequests(status),
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void loadUsers(keyword);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await updateRoleMutation.mutateAsync({
        userId,
        role: newRole,
      });

      if (res.success) {
        setActionSuccess(`Cập nhật vai trò thành ${newRole} thành công!`);
      }
    } catch (error: unknown) {
      message.error(getErrorMessage(error, "Cập nhật vai trò thất bại."));
    }
  };

  const handleToggleVerify = async (userId: string) => {
    try {
      const res = await toggleVerificationMutation.mutateAsync(userId);

      if (res.success) {
        setActionSuccess("Thay đổi trạng thái xác thực thành công!");
      }
    } catch {
      message.error("Thay đổi trạng thái thất bại.");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    Modal.confirm({
      title: "Xóa tài khoản người dùng?",
      content: "Thao tác này sẽ xóa tài khoản người dùng khỏi hệ thống.",
      okText: "Xóa tài khoản",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const res = await deleteUserMutation.mutateAsync(userId);
          if (res.success) {
            setActionSuccess("Xóa tài khoản thành công!");
          }
        } catch {
          message.error("Xóa tài khoản thất bại.");
        }
      },
    });
  };

  // Seller Applications Actions
  const openSellerRequest = async (requestId: string) => {
    setSellerRejectReason("");
    setSelectedSellerRequestId(requestId);
  };

  const handleApproveSeller = async (requestId: string) => {
    try {
      const res = await approveSellerMutation.mutateAsync(requestId);

      if (res.success) {
        setActionSuccess(
          "Phê duyệt nâng cấp Seller thành công! Tài khoản đã được chuyển sang vai trò SELLER.",
        );
      }
    } catch (error: unknown) {
      setRequestError(error, "Phê duyệt thất bại.");
    }
  };

  const handleRejectSeller = async (requestId: string) => {
    const reason = sellerRejectReason.trim();
    if (!reason || reason.length > 500) {
      setAdminError("Lý do từ chối phải có từ 1 đến 500 ký tự.");
      return;
    }

    try {
      const res = await rejectSellerMutation.mutateAsync({ requestId, reason });

      if (res.success) {
        setActionSuccess("Đã từ chối đơn đăng ký Seller.");
      }
    } catch (error: unknown) {
      setRequestError(error, "Từ chối thất bại.");
    }
  };

  // Report Moderation Actions
  const handleResolveReport = async (reportId: string, status: string) => {
    try {
      const res = await resolveReportMutation.mutateAsync({ reportId, status });

      if (res.success) {
        setActionSuccess("Cập nhật trạng thái báo cáo thành công!");
      }
    } catch {
      message.error("Cập nhật thất bại.");
    }
  };

  const handleDeleteReportedListing = async (listingId: string) => {
    let reason = '';
    Modal.confirm({
      title: "Ẩn tin đăng vi phạm?",
      content: createElement('div', { className: 'space-y-3' },
        createElement('p', null, 'Tin sẽ không nhận đơn mới. Người đăng phải gửi duyệt lại. Đơn hàng và đánh giá cũ được giữ.'),
        createElement(Input.TextArea, { 'aria-label': 'Lý do ẩn tin', placeholder: 'Nhập lý do ẩn tin (bắt buộc)', maxLength: 500, rows: 4, onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => { reason = event.target.value; } })),
      okText: "Ẩn tin",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        if (!reason.trim()) {
          message.error('Vui lòng nhập lý do ẩn tin.');
          throw new Error('Lý do ẩn tin không được để trống.');
        }
        try {
          const res = await deleteListingMutation.mutateAsync({ listingId, reason: reason.trim() });
          if (res.success) {
            setActionSuccess(
              "Đã ẩn tin vi phạm; đơn hàng và đánh giá vẫn được giữ lại.",
            );
          }
        } catch (error) {
          message.error(getErrorMessage(error, 'Ẩn tin thất bại.'));
          throw error;
        }
      },
    });
  };

  // Forum Moderation Actions
  const handleDeleteThread = async (postId: string) => {
    Modal.confirm({
      title: "Xóa bài viết cộng đồng?",
      content: "Bài viết và toàn bộ bình luận sẽ bị xóa khỏi cộng đồng sau khi xác nhận.",
      okText: "Xóa bài viết",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const res = await deleteThreadMutation.mutateAsync(postId);
          if (res.success) {
            setActionSuccess("Đã xóa bài viết cộng đồng thành công!");
          }
        } catch (error) {
          message.error(getErrorMessage(error, "Xóa bài viết thất bại."));
        }
      },
    });
  };

  const handleTogglePinThread = async (postId: string) => {
    try {
      const res = await togglePinThreadMutation.mutateAsync(postId);
      if (res.success) {
        setActionSuccess(res.message || "Đã cập nhật trạng thái ghim bài viết.");
      }
    } catch (error) {
      message.error(getErrorMessage(error, "Không thể cập nhật trạng thái ghim."));
    }
  };

  const handleDeleteChannel = async (channelId: string, channelName: string) => {
    Modal.confirm({
      title: `Xóa chuyên mục "${channelName}"?`,
      content: "Chỉ có thể xóa chuyên mục chưa có bài viết nào.",
      okText: "Xóa chuyên mục",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const res = await deleteChannelMutation.mutateAsync(channelId);
          if (res.success) {
            setActionSuccess("Đã xóa chuyên mục thành công!");
          }
        } catch (error) {
          message.error(getErrorMessage(error, "Không thể xóa chuyên mục."));
        }
      },
    });
  };

  const handleCreateBoxChannel = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const res = await createChannelMutation.mutateAsync({
        name: newBoxName,
        description: newBoxDesc,
        categoryName: newBoxCategory,
      });

      if (res.success && res.data) {
        setActionSuccess("Tạo chuyên mục mới thành công!");
        setShowChannelModal(false);
        setNewBoxName("");
        setNewBoxDesc("");
      }
    } catch (error) {
      message.error(getErrorMessage(error, "Tạo chuyên mục thất bại."));
    }
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    overviewDays,
    setOverviewDays,
    loadingStats: statsQuery.isLoading,
    refreshingStats: statsQuery.isFetching,
    refreshStats: statsQuery.refetch,
    users,
    keyword,
    setKeyword,
    loadingUsers,
    sellerRequests,
    loadingSellers,
    sellerStatusFilter,
    setSellerStatusFilter,
    selectedSellerRequest,
    setSelectedSellerRequest,
    sellerRejectReason,
    setSellerRejectReason,
    sellerActionLoading,
    reports,
    loadingReports,
    reportFilter,
    setReportFilter,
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
    actionSuccess,
    adminAccess,
    verifiedRole,
    adminError,
    loadSellerRequests,
    handleSearch,
    handleRoleChange,
    handleToggleVerify,
    handleDeleteUser,
    openSellerRequest,
    handleApproveSeller,
    handleRejectSeller,
    handleResolveReport,
    handleDeleteReportedListing,
    handleDeleteThread,
    handleTogglePinThread,
    handleDeleteChannel,
    handleCreateBoxChannel,
  };
}
