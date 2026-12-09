import { useCallback, useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionConstructor = new () => Recognition;

const SpeechRecognition: RecognitionConstructor | undefined =
  typeof window === "undefined"
    ? undefined
    : ((window as unknown as Record<string, RecognitionConstructor | undefined>).SpeechRecognition ??
      (window as unknown as Record<string, RecognitionConstructor | undefined>).webkitSpeechRecognition);

const ERRORS: Record<string, string> = {
  "not-allowed": "Trình duyệt chưa cho dùng micro.",
  "service-not-allowed": "Trình duyệt chưa cho dùng micro.",
  "no-speech": "Chưa nghe thấy gì, bạn thử nói lại nhé.",
  "audio-capture": "Không tìm thấy micro.",
};

// Nhập bằng giọng nói qua nhận dạng có sẵn của trình duyệt; chữ nói được nối sau phần đã gõ.
export function useSpeechInput(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);

  const cancel = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    setError(null);
  }, []);

  useEffect(() => cancel, [cancel]);

  const toggle = (typed: string) => {
    if (!SpeechRecognition) return;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    recognition.interimResults = true;
    recognition.continuous = false;
    const prefix = typed.trim() ? `${typed.trimEnd()} ` : "";
    recognition.onresult = (event) => {
      const spoken = Array.from(event.results, (result) => result[0]?.transcript ?? "").join("");
      onText(prefix + spoken);
    };
    recognition.onerror = (event) => {
      if (event.error !== "aborted" && event.error !== "network") setError(ERRORS[event.error] ?? "Không nhận được giọng nói, bạn thử lại nhé.");
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      setListening(false);
    };
    recognitionRef.current = recognition;
    setError(null);
    setListening(true);
    recognition.start();
  };

  return { supported: Boolean(SpeechRecognition), listening, error, toggle, cancel };
}
