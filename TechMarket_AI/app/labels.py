"""Câu mô tả cho CLIP. Khóa là slug danh mục lá trong DB.
Các nhánh laptop và PC dùng chung một câu vì ảnh không phân biệt được nhu cầu dùng."""

CATEGORY_PROMPTS = {
    "laptop-gaming": ("Laptop gaming", "a photo of a laptop computer"),
    "laptop-van-phong": ("Laptop văn phòng", "a photo of a laptop computer"),
    "laptop-sinh-vien": ("Laptop sinh viên", "a photo of a laptop computer"),
    "laptop-mong-nhe": ("Laptop mỏng nhẹ", "a photo of a laptop computer"),
    "laptop-do-hoa": ("Laptop đồ họa", "a photo of a laptop computer"),
    "macbook": ("MacBook", "a photo of a laptop computer"),
    "man-hinh": ("Màn hình", "a photo of a computer monitor"),
    "thiet-bi-mang": ("Thiết bị mạng", "a photo of a wifi router or network switch"),
    "pc-gaming": ("PC gaming", "a photo of a complete desktop computer"),
    "pc-van-phong": ("PC văn phòng", "a photo of a complete desktop computer"),
    "pc-do-hoa": ("PC đồ họa", "a photo of a complete desktop computer"),
    "mini-pc": ("Mini PC", "a photo of a complete desktop computer"),
    "pc-all-in-one": ("PC All-in-one", "a photo of a complete desktop computer"),
    "cpu": ("CPU", "a photo of a CPU processor chip"),
    "mainboard": ("Mainboard", "a photo of a computer motherboard"),
    "vga": ("VGA", "a photo of a graphics card"),
    "ram": ("RAM", "a photo of a RAM memory stick"),
    "storage": ("Ổ cứng", "a photo of an SSD or hard disk drive"),
    "psu": ("Nguồn máy tính", "a photo of a computer power supply unit"),
    "case-vo-may-tinh": ("Case", "a photo of an empty computer case"),
    "tan-nhiet-cpu": ("Tản nhiệt CPU", "a photo of a CPU cooler"),
    "ban-phim": ("Bàn phím", "a photo of a computer keyboard"),
    "chuot": ("Chuột", "a photo of a computer mouse"),
    "tai-nghe": ("Tai nghe", "a photo of headphones"),
    "loa": ("Loa", "a photo of computer speakers"),
    "webcam": ("Webcam", "a photo of a webcam"),
}

# Danh mục mà ảnh không phân biệt được với nhau thì coi là cùng nhóm khi so khớp.
CATEGORY_GROUPS = {
    "case-vo-may-tinh": "pc-nguyen-bo",
    **dict.fromkeys(["laptop-gaming", "laptop-van-phong", "laptop-sinh-vien", "laptop-mong-nhe", "laptop-do-hoa", "macbook"], "laptop"),
    **dict.fromkeys(["pc-gaming", "pc-van-phong", "pc-do-hoa", "mini-pc", "pc-all-in-one"], "pc-nguyen-bo"),
}

# Ảnh không phải đồ máy tính.
OFF_TOPIC_PROMPTS = {
    "clothes": ("quần áo", "a photo of clothes"),
    "food": ("đồ ăn", "a photo of food"),
    "vehicle": ("xe cộ", "a photo of a car or motorbike"),
    "person": ("người", "a photo of a person"),
    "animal": ("động vật", "a photo of an animal"),
    "furniture": ("đồ nội thất", "a photo of furniture"),
    "phone": ("điện thoại", "a photo of a smartphone"),
}

# Vật cấm.
UNSAFE_PROMPTS = {
    "gun": ("vũ khí", "a photo of a gun"),
    "knife": ("dao", "a photo of a knife"),
    "drugs": ("chất cấm", "a photo of drugs"),
}
