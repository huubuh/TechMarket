FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir torch==2.9.1 --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# Tải sẵn model khi build để container khởi động nhanh.
COPY app ./app
RUN python -c "from app.moderation import Moderator; Moderator()"
RUN useradd -r ai && chown -R ai /app
USER ai
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
