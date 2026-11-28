from dataclasses import dataclass

from PIL import Image

from app.labels import CATEGORY_GROUPS, CATEGORY_PROMPTS, OFF_TOPIC_PROMPTS, UNSAFE_PROMPTS

NSFW_THRESHOLD = 0.7
# Ảnh thật thường lẫn đồ khác nên xác suất bị chia nhỏ; ngưỡng thấp để nghi vấn thì chuyển admin.
OFF_TOPIC_THRESHOLD = 0.1
UNSAFE_THRESHOLD = 0.2

LABELS = {**CATEGORY_PROMPTS, **OFF_TOPIC_PROMPTS, **UNSAFE_PROMPTS}


@dataclass
class ImageScore:
    name: str                 # "Ảnh 1", "Video (khung 2)"
    nsfw: float               # xác suất nhạy cảm
    labels: dict[str, float]  # slug/nhãn -> xác suất CLIP (tổng = 1)
    check_category: bool      # khung video không bắt buộc khớp danh mục


def decide(scores: list[ImageScore], category_slug: str) -> list[str]:
    """Trả về danh sách lý do cần admin xem; rỗng nghĩa là đạt."""
    reasons = []
    for score in scores:
        unsafe = max(UNSAFE_PROMPTS, key=lambda key: score.labels[key])
        off_topic = max(OFF_TOPIC_PROMPTS, key=lambda key: score.labels[key])
        if score.nsfw >= NSFW_THRESHOLD:
            reasons.append(f"{score.name}: có thể chứa nội dung nhạy cảm")
        elif score.labels[unsafe] >= UNSAFE_THRESHOLD:
            reasons.append(f"{score.name}: có thể chứa {UNSAFE_PROMPTS[unsafe][0]}")
        elif score.labels[off_topic] >= OFF_TOPIC_THRESHOLD:
            reasons.append(f"{score.name}: có {OFF_TOPIC_PROMPTS[off_topic][0]}, không giống ảnh sản phẩm")

    if category_slug not in CATEGORY_PROMPTS:
        reasons.append("Danh mục chưa hỗ trợ kiểm tra ảnh tự động")
        return reasons

    images = [score for score in scores if score.check_category]
    if not images:
        return reasons
    # Đạt khi ít nhất một ảnh giống nhóm của danh mục đã chọn nhất.
    group = CATEGORY_GROUPS.get(category_slug, category_slug)
    if not any(CATEGORY_GROUPS.get(slug, slug) == group for score in images for slug in top_categories(score, 1)):
        guess = top_categories(images[0], 1)[0]
        reasons.append(f"Ảnh không khớp danh mục {CATEGORY_PROMPTS[category_slug][0]}"
                       f" (giống {CATEGORY_PROMPTS[guess][0]} hơn)")
    return reasons


def top_categories(score: ImageScore, count: int) -> list[str]:
    ranked = sorted((slug for slug in score.labels if slug in CATEGORY_PROMPTS),
                    key=lambda slug: score.labels[slug], reverse=True)
    return ranked[:count]


class Moderator:
    """Nạp CLIP và model NSFW một lần lúc khởi động."""

    def __init__(self):
        import torch
        from transformers import CLIPModel, CLIPProcessor, pipeline

        self.torch = torch
        self.clip = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").eval()
        self.processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        self.nsfw = pipeline("image-classification", model="Falconsai/nsfw_image_detection")
        self.keys = list(LABELS)
        texts = [LABELS[key][1] for key in self.keys]
        with torch.no_grad():
            tokens = self.processor(text=texts, return_tensors="pt", padding=True)
            features = self.clip.get_text_features(**tokens)
            self.text_features = features / features.norm(dim=-1, keepdim=True)

    def score(self, name: str, image: Image.Image, check_category: bool) -> ImageScore:
        with self.torch.no_grad():
            pixels = self.processor(images=image, return_tensors="pt")
            features = self.clip.get_image_features(**pixels)
            features = features / features.norm(dim=-1, keepdim=True)
            logits = self.clip.logit_scale.exp() * features @ self.text_features.T
            probs = logits.softmax(dim=-1)[0].tolist()
        nsfw = next((item["score"] for item in self.nsfw(image) if item["label"] == "nsfw"), 0.0)
        return ImageScore(name, nsfw, dict(zip(self.keys, probs)), check_category)
