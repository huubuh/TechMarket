FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir torch==2.9.1 --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
ENV HF_HOME=/app/.cache/huggingface
COPY app ./app
RUN python -c "from app.moderation import Moderator; Moderator()"
RUN useradd -r ai && chown -R ai /app
USER ai
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
