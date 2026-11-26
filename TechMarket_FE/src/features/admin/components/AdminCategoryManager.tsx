import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Edit3,
  FolderPlus,
  FolderTree,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Select,
  Tree,
  message,
  type TreeProps,
} from "@/components/ui/antd";
import CategoryIcon from "@/features/listing/components/CategoryIcon";
import type {
  CategoryOption,
  CategorySpecField,
} from "@/features/listing/types";
import { getErrorMessage } from "../utils/adminError";
import { uploadApi } from "@/features/upload/services/uploadApi";
import {
  collectCategoryKeys,
  collectDescendantIds,
  flattenCategoryTree,
  reorderCategoryTree,
  slugifyCategoryName,
} from "../utils/categoryTree";
import { useAdminCategories } from "../hooks/useAdminCategories";
import type { CategoryUpsertPayload } from "../types";

interface CategoryFormState {
  name: string;
  slug: string;
  parentId: string;
  iconUrl: string;
  fields: CategoryFormSpecField[];
}

interface CategoryFormSpecField extends CategorySpecField {
  id: string;
}

let nextSpecFieldId = 0;

function createSpecFieldId(): string {
  nextSpecFieldId += 1;
  return `category-spec-${nextSpecFieldId}`;
}

function getNextPropertyKey(fields: CategoryFormSpecField[]): string {
  const usedKeys = new Set(fields.map((field) => field.key.trim()));
  let suffix = 1;
  let key = `property_${suffix}`;

  while (usedKeys.has(key)) {
    suffix += 1;
    key = `property_${suffix}`;
  }

  return key;
}

type CategoryDropInfo = Parameters<NonNullable<TreeProps["onDrop"]>>[0];
type CategoryDragStartInfo = Parameters<
  NonNullable<TreeProps["onDragStart"]>
>[0];

interface CategoryTreeNode {
  key: string;
  title: ReactNode;
  children?: CategoryTreeNode[];
}

function getRelativeDropPosition(info: CategoryDropInfo): -1 | 1 | null {
  if (!info.dropToGap) return null;

  // Ant Design trả dropPosition tuyệt đối khi onDrop (ví dụ: 2, 3...).
  // Chuẩn hóa về -1 (phía trên) hoặc 1 (phía dưới) so với node đích.
  const targetIndex = Number(info.node.pos.split("-").pop());
  const relativePosition = info.dropPosition - targetIndex;
  return relativePosition === -1 || relativePosition === 1
    ? relativePosition
    : null;
}

const EMPTY_FORM: CategoryFormState = {
  name: "",
  slug: "",
  parentId: "",
  iconUrl: "",
  fields: [],
};

const SPEC_TYPES = [
  { value: "text", label: "Văn bản" },
  { value: "number", label: "Số" },
  { value: "select", label: "Danh sách lựa chọn" },
  { value: "boolean", label: "Đúng/Sai" },
];

function findCategory(
  categories: CategoryOption[],
  categoryId: number,
): CategoryOption | null {
  for (const category of categories) {
    if (category.id === categoryId) return category;
    const found = category.children?.length
      ? findCategory(category.children, categoryId)
      : null;
    if (found) return found;
  }
  return null;
}

function getFormState(
  category: CategoryOption | null,
  parentId: number | null = null,
): CategoryFormState {
  if (!category) {
    return {
      ...EMPTY_FORM,
      parentId: parentId === null ? "" : String(parentId),
    };
  }

  const isLeaf = !category.children?.length;
  return {
    name: category.name,
    slug: category.slug,
    parentId: category.parentId == null ? "" : String(category.parentId),
    iconUrl: category.iconUrl ?? "",
    fields: isLeaf
      ? (category.specTemplate?.fields ?? []).map((field) => ({
          id: createSpecFieldId(),
          ...field,
          options: field.options ? [...field.options] : undefined,
        }))
      : [],
  };
}

function CategoryNodeTitle({
  category,
  onAddChild,
  onEdit,
  onDelete,
}: {
  category: CategoryOption;
  onAddChild: (categoryId: number) => void;
  onEdit: (categoryId: number) => void;
  onDelete: (category: CategoryOption) => void;
}) {
  return (
    <div className="flex items-center justify-between min-w-0 gap-3 py-1">
      <div className="flex items-center min-w-0 gap-2">
        <GripVertical
          className="w-4 h-4 text-slate-400 shrink-0 cursor-grab"
          aria-hidden="true"
        />
        <span className="flex items-center justify-center w-8 h-8 overflow-hidden border rounded-lg shrink-0 border-slate-200 bg-slate-50">
          <CategoryIcon
            iconUrl={category.iconUrl}
            fallbackIcon={ImageIcon}
            className="object-contain w-5 h-5 text-slate-400"
          />
        </span>
        <span className="font-semibold truncate text-slate-800">
          {category.name}
        </span>
      </div>
      <div
        className="flex items-center gap-1 shrink-0"
        onClick={(event) => event.stopPropagation()}
      >
        <Button
          type="text"
          size="small"
          title="Thêm danh mục con"
          aria-label={`Thêm danh mục con cho ${category.name}`}
          icon={<FolderPlus className="w-4 h-4" />}
          className="!text-cyan-700 hover:!bg-cyan-50"
          onClick={() => onAddChild(category.id)}
        />
        <Button
          type="text"
          size="small"
          title="Sửa danh mục"
          aria-label={`Sửa ${category.name}`}
          icon={<Edit3 className="w-4 h-4" />}
          className="!text-slate-600 hover:!bg-slate-100"
          onClick={() => onEdit(category.id)}
        />
        <Button
          type="text"
          size="small"
          className="icon-delete-btn"
          title="Xóa danh mục"
          aria-label={`Xóa ${category.name}`}
          icon={<Trash2 className="w-4 h-4" />}
          onClick={() => onDelete(category)}
        />
      </div>
    </div>
  );
}

export default function AdminCategoryManager() {
  const {
    categories,
    loading,
    error,
    refetch,
    saveCategory,
    deleteCategory,
    reorderCategories,
  } = useAdminCategories();
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [iconPreviewError, setIconPreviewError] = useState(false);
  const dragPreviewHostRef = useRef<HTMLElement | null>(null);
  const formSessionRef = useRef(0);
  const iconUploadRequestRef = useRef(0);
  const saveRequestRef = useRef(0);
  const hasInitializedExpansionRef = useRef(false);

  const cleanupDragPreview = () => {
    dragPreviewHostRef.current?.remove();
    dragPreviewHostRef.current = null;
  };

  useEffect(() => {
    if (hasInitializedExpansionRef.current || categories.length === 0) return;

    setExpandedKeys(collectCategoryKeys(categories));
    hasInitializedExpansionRef.current = true;
  }, [categories]);

  useEffect(
    () => () => {
      dragPreviewHostRef.current?.remove();
      dragPreviewHostRef.current = null;
      formSessionRef.current += 1;
      iconUploadRequestRef.current += 1;
      saveRequestRef.current += 1;
    },
    [],
  );

  const editingCategory = useMemo(
    () => (editingId === null ? null : findCategory(categories, editingId)),
    [categories, editingId],
  );
  const editingDescendantIds = useMemo(
    () =>
      editingCategory
        ? collectDescendantIds(editingCategory)
        : new Set<number>(),
    [editingCategory],
  );
  const isEditingLeaf = !editingCategory || !editingCategory.children?.length;
  const parentOptions = useMemo(
    () =>
      flattenCategoryTree(categories)
        .filter(
          ({ category }) =>
            category.id !== editingId && !editingDescendantIds.has(category.id),
        )
        .map(({ category, depth }) => ({
          value: String(category.id),
          label: `${"— ".repeat(depth)}${category.name}`,
        })),
    [categories, editingDescendantIds, editingId],
  );

  const openCreate = (parentId: number | null = null) => {
    formSessionRef.current += 1;
    iconUploadRequestRef.current += 1;
    saveRequestRef.current += 1;
    setUploadingIcon(false);
    setSaving(false);
    setEditingId(null);
    setForm(getFormState(null, parentId));
    setSlugTouched(false);
    setFormError(null);
    setIconPreviewError(false);
    setModalOpen(true);
  };

  const openEdit = (categoryId: number) => {
    const category = findCategory(categories, categoryId);
    if (!category) return;
    formSessionRef.current += 1;
    iconUploadRequestRef.current += 1;
    saveRequestRef.current += 1;
    setUploadingIcon(false);
    setSaving(false);
    setEditingId(categoryId);
    setForm(getFormState(category));
    setSlugTouched(true);
    setFormError(null);
    setIconPreviewError(false);
    setModalOpen(true);
  };

  const closeForm = () => {
    formSessionRef.current += 1;
    iconUploadRequestRef.current += 1;
    saveRequestRef.current += 1;
    setUploadingIcon(false);
    setSaving(false);
    setModalOpen(false);
  };

  const invalidateIconUpload = () => {
    iconUploadRequestRef.current += 1;
    setUploadingIcon(false);
  };

  const handleDelete = (category: CategoryOption) => {
    Modal.confirm({
      title: `Xóa danh mục “${category.name}”?`,
      content: category.children?.length
        ? "Danh mục đang có danh mục con và sẽ không thể xóa."
        : "Chỉ danh mục không có tin đăng mới được xóa.",
      okText: "Xóa danh mục",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteCategory(category.id);
          message.success("Xóa danh mục thành công.");
        } catch (deleteError: unknown) {
          message.error(
            getErrorMessage(deleteError, "Không thể xóa danh mục."),
          );
        }
      },
    });
  };

  const handleTreeDrop = async (info: CategoryDropInfo) => {
    cleanupDragPreview();
    setDraggingId(null);
    const draggedId = Number(info.dragNode.key);
    let targetId = Number(info.node.key);
    let dropPosition = getRelativeDropPosition(info);

    // rc-tree xem vùng ngay phía trên danh mục con đầu tiên là thao tác thả
    // vào danh mục cha đang mở. Chuyển trường hợp này thành đưa phần tử lên
    // đầu danh sách cùng cấp để danh mục con kéo được theo cả hai chiều.
    if (dropPosition === null && !info.dropToGap) {
      const draggedCategory = findCategory(categories, draggedId);
      const targetCategory = findCategory(categories, targetId);
      const firstSibling = targetCategory?.children?.find(
        (category) => category.id !== draggedId,
      );

      if (
        draggedCategory &&
        targetCategory &&
        (draggedCategory.parentId ?? null) === targetCategory.id &&
        firstSibling
      ) {
        targetId = firstSibling.id;
        dropPosition = -1;
      }
    }

    if (dropPosition === null) {
      message.info("Chỉ có thể kéo giữa các danh mục cùng cấp.");
      return;
    }

    const result = reorderCategoryTree(
      categories,
      draggedId,
      targetId,
      dropPosition,
    );
    if (!result) {
      message.info("Chỉ có thể sắp xếp các danh mục cùng cấp.");
      return;
    }

    setReordering(true);
    try {
      await reorderCategories(
        {
          parentId: result.parentId,
          categoryIds: result.categoryIds,
        },
        result.categories,
      );
      message.success("Đã cập nhật thứ tự danh mục.");
    } catch (reorderError: unknown) {
      message.error(
        getErrorMessage(reorderError, "Không thể cập nhật thứ tự danh mục."),
      );
    } finally {
      setReordering(false);
    }
  };

  const handleTreeDragStart = (info: CategoryDragStartInfo) => {
    cleanupDragPreview();
    setDraggingId(Number(info.node.key));

    const sourceNode = info.event.currentTarget;
    const sourceContent =
      sourceNode.querySelector<HTMLElement>(".ant-tree-node-content-wrapper") ??
      sourceNode;
    const sourceRect = sourceContent.getBoundingClientRect();
    const previewWidth = Math.max(1, Math.round(sourceRect.width));
    const previewHeight = Math.max(1, Math.round(sourceRect.height));
    const preview = sourceContent.cloneNode(true) as HTMLElement;
    const previewHost = document.createElement("div");

    previewHost.className = "ant-tree category-drag-preview-host";
    Object.assign(previewHost.style, {
      position: "fixed",
      left: "-10000px",
      top: "-10000px",
      width: `${previewWidth}px`,
      height: `${previewHeight}px`,
      pointerEvents: "none",
    });

    preview.classList.remove("dragging");
    preview.classList.remove("ant-tree-node-selected");
    preview.classList.add("category-drag-preview");
    preview.setAttribute("aria-hidden", "true");
    preview.removeAttribute("id");
    preview.querySelectorAll("[id]").forEach((element) => {
      element.removeAttribute("id");
    });
    Object.assign(preview.style, {
      position: "relative",
      left: "0",
      top: "0",
      width: `${previewWidth}px`,
      minWidth: `${previewWidth}px`,
      height: `${previewHeight}px`,
      margin: "0",
      transform: "none",
      pointerEvents: "none",
    });

    previewHost.appendChild(preview);
    document.body.appendChild(previewHost);
    dragPreviewHostRef.current = previewHost;

    const offsetX = Math.max(
      0,
      Math.min(previewWidth, Math.round(info.event.clientX - sourceRect.left)),
    );
    const offsetY = Math.max(
      0,
      Math.min(previewHeight, Math.round(info.event.clientY - sourceRect.top)),
    );

    try {
      info.event.dataTransfer.effectAllowed = "move";
      info.event.dataTransfer.setDragImage(preview, offsetX, offsetY);
    } catch {
      // Giữ fallback drag image mặc định nếu trình duyệt không hỗ trợ setDragImage.
    }
  };

  const handleTreeDragEnd = () => {
    cleanupDragPreview();
    setDraggingId(null);
  };

  const updateField = <K extends keyof CategoryFormState>(
    field: K,
    value: CategoryFormState[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleIconUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      message.error("Vui lòng chọn một tệp hình ảnh.");
      return;
    }

    const sessionId = formSessionRef.current;
    const requestId = iconUploadRequestRef.current + 1;
    iconUploadRequestRef.current = requestId;
    setUploadingIcon(true);
    try {
      const response = await uploadApi.uploadImage(file, "categories");
      if (!response.success || !response.data?.url) {
        throw new Error(response.message || "Không thể tải ảnh danh mục.");
      }

      if (
        formSessionRef.current === sessionId &&
        iconUploadRequestRef.current === requestId
      ) {
        updateField("iconUrl", response.data.url);
        setIconPreviewError(false);
        message.success("Tải ảnh danh mục thành công.");
      }
    } catch (uploadError: unknown) {
      if (
        formSessionRef.current === sessionId &&
        iconUploadRequestRef.current === requestId
      ) {
        message.error(
          getErrorMessage(uploadError, "Không thể tải ảnh danh mục."),
        );
      }
    } finally {
      if (
        formSessionRef.current === sessionId &&
        iconUploadRequestRef.current === requestId
      ) {
        setUploadingIcon(false);
      }
    }
  };

  const handleNameChange = (value: string) => {
    setForm((current) => ({
      ...current,
      name: value,
      ...(editingId === null && !slugTouched
        ? { slug: slugifyCategoryName(value) }
        : {}),
    }));
  };

  const updateSpecField = (
    index: number,
    key: keyof CategorySpecField,
    value: string | string[],
  ) => {
    setForm((current) => {
      const fields = current.fields.map((field, fieldIndex) => {
        if (fieldIndex !== index) return field;
        const next = { ...field, [key]: value } as CategoryFormSpecField;
        if (key === "type" && value !== "select") next.options = undefined;
        return next;
      });
      return { ...current, fields };
    });
  };

  const addSpecField = () => {
    setForm((current) => ({
      ...current,
      fields: [
        ...current.fields,
        {
          id: createSpecFieldId(),
          label: "",
          key: getNextPropertyKey(current.fields),
          type: "text",
        },
      ],
    }));
  };

  const removeSpecField = (index: number) => {
    setForm((current) => ({
      ...current,
      fields: current.fields.filter((_, fieldIndex) => fieldIndex !== index),
    }));
  };

  const moveSpecField = (index: number, direction: -1 | 1) => {
    setForm((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.fields.length) return current;
      const fields = [...current.fields];
      [fields[index], fields[nextIndex]] = [fields[nextIndex], fields[index]];
      return { ...current, fields };
    });
  };

  const validateForm = () => {
    if (!form.name.trim()) return "Tên danh mục không được để trống.";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      return "Slug chỉ được gồm chữ thường, số và dấu gạch ngang.";
    }
    if (!isEditingLeaf && form.fields.length > 0) {
      return "Category cha không được có cấu hình thông số.";
    }

    const keys = new Set<string>();
    for (const field of form.fields) {
      if (!field.label?.trim()) return "Tên thuộc tính không được để trống.";
      if (!/^[a-z][a-z0-9_]*$/.test(field.key.trim())) {
        return "Key thuộc tính chỉ được gồm chữ thường, số và dấu gạch dưới.";
      }
      if (keys.has(field.key.trim()))
        return "Các key thuộc tính không được trùng nhau.";
      keys.add(field.key.trim());
      if (!field.type) return "Vui lòng chọn kiểu cho mọi thuộc tính.";
      if (field.type === "select" && !field.options?.length) {
        return `Thuộc tính “${field.label}” cần có ít nhất một option.`;
      }
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (uploadingIcon) {
      setFormError("Vui lòng chờ ảnh danh mục tải xong trước khi lưu.");
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const fields = isEditingLeaf
      ? form.fields.map((field) => ({
          label: field.label.trim(),
          key: field.key.trim(),
          type: field.type,
          options:
            field.type === "select"
              ? [
                  ...new Set(
                    (field.options ?? [])
                      .map((option) => option.trim())
                      .filter(Boolean),
                  ),
                ]
              : undefined,
          placeholder: field.placeholder?.trim() || undefined,
          filterable: field.filterable,
          unit: field.unit,
          filterOptions: field.filterOptions,
        }))
      : [];
    const payload: CategoryUpsertPayload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      parentId: form.parentId ? Number(form.parentId) : null,
      iconUrl: form.iconUrl.trim() || null,
      specTemplate: fields.length > 0 ? { fields } : null,
    };

    const sessionId = formSessionRef.current;
    const saveRequestId = saveRequestRef.current + 1;
    saveRequestRef.current = saveRequestId;
    const isCurrentSave = () =>
      formSessionRef.current === sessionId &&
      saveRequestRef.current === saveRequestId;

    setSaving(true);
    setFormError(null);
    try {
      await saveCategory(editingId, payload);
      if (!isCurrentSave()) return;

      message.success(
        editingId === null
          ? "Tạo danh mục thành công."
          : "Cập nhật danh mục thành công.",
      );
      closeForm();
    } catch (saveError: unknown) {
      if (isCurrentSave()) {
        setFormError(getErrorMessage(saveError, "Không thể lưu danh mục."));
      }
    } finally {
      if (isCurrentSave()) setSaving(false);
    }
  };

  const allowCategoryDrop: NonNullable<TreeProps["allowDrop"]> = ({
    dragNode,
    dropNode,
    dropPosition,
  }) => {
    const draggedCategory = findCategory(categories, Number(dragNode.key));
    const targetCategory = findCategory(categories, Number(dropNode.key));
    if (!draggedCategory || !targetCategory) return false;

    // rc-tree báo vùng phía trên danh mục con đầu tiên là thả vào danh mục
    // cha đang mở. Chỉ cho phép khi phần tử kéo đã thuộc cha đó; hàm
    // handleTreeDrop sẽ chuyển nó thành thao tác đưa lên đầu cùng cấp.
    if (dropPosition === 0) {
      return draggedCategory.parentId === targetCategory.id;
    }

    return (
      (draggedCategory.parentId ?? null) === (targetCategory.parentId ?? null)
    );
  };

  const buildTreeData = (nodes: CategoryOption[]): CategoryTreeNode[] =>
    nodes.map((category) => ({
      key: String(category.id),
      title: (
        <CategoryNodeTitle
          category={category}
          onAddChild={openCreate}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      ),
      children: category.children?.length
        ? buildTreeData(category.children)
        : undefined,
    }));

  return (
    <>
      <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FolderTree className="w-5 h-5 text-cyan-600" />
              Quản lý danh mục
            </h2>
          </div>
          <Button
            type="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => openCreate()}
          >
            Thêm danh mục
          </Button>
        </div>

        {error ? (
          <div className="flex items-center justify-between gap-3 p-4 text-sm border rounded-xl border-status-danger-border bg-status-danger-soft text-status-danger-strong">
            <span>{getErrorMessage(error, "Không thể tải danh mục.")}</span>
            <Button type="text" onClick={() => void refetch()}>
              Thử lại
            </Button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-cyan-600" /> Đang tải
            cây danh mục...
          </div>
        ) : categories.length === 0 ? (
          <div className="text-sm text-center border border-dashed rounded-xl border-slate-300 py-14 text-slate-500">
            Chưa có danh mục nào.
          </div>
        ) : (
          <Tree
            className={`admin-category-tree${
              draggingId !== null ? " is-dragging" : ""
            }`}
            blockNode
            showLine
            selectable={false}
            draggable={{
              icon: false,
              nodeDraggable: (node) => {
                const category = findCategory(categories, Number(node.key));
                return !reordering && Boolean(category);
              },
            }}
            allowDrop={allowCategoryDrop}
            onDragStart={handleTreeDragStart}
            onDragEnd={handleTreeDragEnd}
            onDrop={(info) => void handleTreeDrop(info)}
            expandedKeys={expandedKeys}
            onExpand={(keys) => {
              if (draggingId !== null) return;
              setExpandedKeys(keys.map(String));
            }}
            treeData={buildTreeData(categories) as never}
          />
        )}
      </div>

      <Modal
        open={modalOpen}
        centered
        width={760}
        title={editingId === null ? "Thêm danh mục" : "Chỉnh sửa danh mục"}
        onCancel={closeForm}
        footer={null}
      >
        <form onSubmit={handleSubmit} className="pt-2 space-y-5">
          {formError && (
            <div className="p-3 text-sm border rounded-xl border-status-danger-border bg-status-danger-soft text-status-danger-strong">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Tên danh mục *
              <Input
                className="mt-1.5"
                value={form.name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="VD: Card đồ họa"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Slug *
              <Input
                className="mt-1.5"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  updateField("slug", event.target.value.toLowerCase());
                }}
                placeholder="card-do-hoa"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Danh mục cha
              <Select
                allowClear
                className="mt-1.5 w-full"
                value={form.parentId || undefined}
                placeholder="Để trống nếu là danh mục gốc"
                options={parentOptions}
                onChange={(value: string | undefined) =>
                  updateField("parentId", value ?? "")
                }
              />
            </label>
            <div className="text-sm font-semibold text-slate-700 sm:col-span-2">
              <span>Ảnh danh mục</span>
              <div className="grid gap-3 mt-1.5 sm:grid-cols-[minmax(0,1fr)_150px]">
                <div className="min-w-0">
                  <Input
                    prefix={<ImageIcon className="w-4 h-4 text-slate-400" />}
                    value={form.iconUrl}
                    onChange={(event) => {
                      invalidateIconUpload();
                      setIconPreviewError(false);
                      updateField("iconUrl", event.target.value);
                    }}
                    placeholder="Dán URL ảnh https://..."
                  />
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold transition border rounded-lg cursor-pointer border-slate-200 text-slate-700 hover:bg-slate-50">
                      {uploadingIcon ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <UploadCloud className="w-4 h-4" />
                      )}
                      {uploadingIcon ? "Đang tải ảnh..." : "tải ảnh"}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={uploadingIcon}
                        onChange={(event) => void handleIconUpload(event)}
                      />
                    </label>
                    {form.iconUrl && (
                      <button
                        type="button"
                        className="text-xs font-medium text-slate-500 hover:text-status-danger"
                        onClick={() => {
                          invalidateIconUpload();
                          setIconPreviewError(false);
                          updateField("iconUrl", "");
                        }}
                      >
                        Xóa ảnh
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-center h-32 overflow-hidden border border-dashed rounded-xl border-slate-200 bg-slate-50">
                  {form.iconUrl.trim() && !iconPreviewError ? (
                    <img
                      src={form.iconUrl.trim()}
                      alt="Xem trước ảnh danh mục"
                      className="object-contain w-full h-full p-3"
                      onError={() => setIconPreviewError(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-xs font-normal text-slate-400">
                      <ImageIcon className="w-7 h-7" />
                      <span>
                        {iconPreviewError ? "URL ảnh lỗi" : "Chưa có ảnh"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {isEditingLeaf && (
            <section className="p-4 border rounded-xl border-slate-200 bg-slate-50">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Cấu hình thông số
                  </h3>
                </div>
                <Button
                  type="default"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={addSpecField}
                >
                  Thêm thuộc tính
                </Button>
              </div>

              <div className="mt-4 space-y-3">
                {form.fields.length === 0 ? (
                  <p className="p-4 text-xs text-center bg-white border border-dashed rounded-lg border-slate-300 text-slate-500">
                    Chưa có thuộc tính nào.
                  </p>
                ) : (
                  form.fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="p-3 bg-white border rounded-xl border-slate-200"
                    >
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="text-xs font-semibold text-slate-600">
                          Tên thuộc tính *
                          <Input
                            size="small"
                            className="mt-1"
                            value={field.label}
                            onChange={(event) =>
                              updateSpecField(
                                index,
                                "label",
                                event.target.value,
                              )
                            }
                            placeholder="Hãng sản xuất"
                          />
                        </label>
                        <label className="text-xs font-semibold text-slate-600">
                          Key *
                          <Input
                            size="small"
                            className="mt-1"
                            value={field.key}
                            onChange={(event) =>
                              updateSpecField(
                                index,
                                "key",
                                event.target.value.toLowerCase(),
                              )
                            }
                            placeholder="brand"
                          />
                        </label>
                        <label className="text-xs font-semibold text-slate-600">
                          Kiểu dữ liệu *
                          <Select
                            size="small"
                            className="w-full mt-1"
                            value={field.type}
                            options={SPEC_TYPES}
                            onChange={(value: CategorySpecField["type"]) =>
                              updateSpecField(index, "type", value)
                            }
                          />
                        </label>
                        <div className="flex items-end justify-end gap-1">
                          <Button
                            type="text"
                            size="small"
                            disabled={index === 0}
                            onClick={() => moveSpecField(index, -1)}
                          >
                            ↑
                          </Button>
                          <Button
                            type="text"
                            size="small"
                            disabled={index === form.fields.length - 1}
                            onClick={() => moveSpecField(index, 1)}
                          >
                            ↓
                          </Button>
                          <Button
                            type="text"
                            danger
                            size="small"
                            icon={<X className="w-4 h-4" />}
                            onClick={() => removeSpecField(index)}
                          />
                        </div>
                        {field.type === "select" && (
                          <label className="text-xs font-semibold text-slate-600 sm:col-span-2 lg:col-span-4">
                            Options *
                            <Select
                              mode="tags"
                              size="small"
                              className="w-full mt-1"
                              value={field.options ?? []}
                              tokenSeparators={[","]}
                              placeholder="Nhập option rồi nhấn Enter"
                              onChange={(values: string[]) =>
                                updateSpecField(index, "options", values)
                              }
                            />
                          </label>
                        )}
                        <label className="text-xs font-semibold text-slate-600 sm:col-span-2 lg:col-span-4">
                          Placeholder (tùy chọn)
                          <Input
                            size="small"
                            className="mt-1"
                            value={field.placeholder ?? ""}
                            onChange={(event) =>
                              updateSpecField(
                                index,
                                "placeholder",
                                event.target.value,
                              )
                            }
                            placeholder="VD: Core i5-12400F"
                          />
                        </label>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button htmlType="button" onClick={closeForm}>
              Hủy
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
              disabled={uploadingIcon}
            >
              Lưu
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
