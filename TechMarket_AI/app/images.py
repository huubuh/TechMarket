from io import BytesIO
from urllib.parse import urlparse

import httpx
from PIL import Image

MAX_BYTES = 10 * 1024 * 1024


class ImageFetchError(Exception):
    pass


def fetch_image(client: httpx.Client, url: str) -> Image.Image:
    # Chỉ tải ảnh trên Cloudinary để tránh bị lợi dụng gọi vào mạng nội bộ.
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname != "res.cloudinary.com":
        raise ImageFetchError(f"URL ảnh không hợp lệ: {url}")
    try:
        with client.stream("GET", url) as response:
            response.raise_for_status()
            data = b""
            for chunk in response.iter_bytes():
                data += chunk
                if len(data) > MAX_BYTES:
                    raise ImageFetchError("Ảnh quá lớn")
        return Image.open(BytesIO(data)).convert("RGB")
    except (httpx.HTTPError, OSError) as error:
        raise ImageFetchError(f"Không tải được ảnh: {url}") from error
