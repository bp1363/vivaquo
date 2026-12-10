import { useCallback, useEffect, useRef, useState } from "react";

const Recognition = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const voiceSupported = Boolean(Recognition && typeof window !== "undefined" && window.speechSynthesis);

const ERRORS = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser's address bar and try again.",
  "service-not-allowed": "Speech recognition is unavailable in this browser.",
  "audio-capture": "No microphone was found. Check your input device.",
  network: "Speech recognition needs an internet connection. Try again or type your answer.",
  "language-not-supported": "This speech language is not supported by your browser.",
  "no-speech": "No speech was detected. Check your microphone and try again.",
};

// Uses the browser's speech service. Recognition quality varies by browser, microphone,
// accent, room noise and network; the transcript remains editable before submission.
export default function useSpeech(lang = "en-IN") {
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognition = useRef(null);
  const speechRun = useRef(0);
  const interimRef = useRef("");
  const onTextRef = useRef(() => {});
  const stoppingRef = useRef(false);

  const stopListening = useCallback(() => {
    const current = recognition.current;
    if (!current) { setListening(false); return Promise.resolve(); }
    stoppingRef.current = true;
    recognition.current = null;
    setListening(false);
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        const remaining = interimRef.current.trim();
        if (remaining) onTextRef.current(remaining);
        interimRef.current = "";
        setInterim("");
        resolve();
      };
      const timeout = setTimeout(finish, 1200);
      current.onend = () => { clearTimeout(timeout); finish(); };
      try { current.stop(); } catch { clearTimeout(timeout); finish(); }
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    speechRun.current += 1;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text, onDone) => {
    if (!window.speechSynthesis) return;
    stopSpeaking();
    const run = speechRun.current;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase())
      || voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0,2).toLowerCase()))
      || null;
    setSpeaking(true);
    utterance.onend = () => {
      if (run !== speechRun.current) return;
      setSpeaking(false);
      onDone?.();
    };
    utterance.onerror = () => {
      if (run === speechRun.current) setSpeaking(false);
    };
    window.speechSynthesis.speak(utterance);
  }, [lang, stopSpeaking]);

  const startListening = useCallback((onText) => {
    if (!Recognition || recognition.current) return;
    stopSpeaking();
    setError("");
    interimRef.current = "";
    onTextRef.current = onText;
    stoppingRef.current = false;

    const r = new Recognition();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 3;

    r.onresult = (event) => {
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript?.trim();
        if (!transcript) continue;
        if (result.isFinal) {
          onTextRef.current(transcript);
          pending = "";
        } else {
          pending = `${pending} ${transcript}`.trim();
        }
      }
      interimRef.current = pending;
      setInterim(pending);
    };

    r.onerror = (event) => {
      const message = ERRORS[event.error];
      if (message) setError(message);
      if (event.error !== "no-speech" && event.error !== "aborted") {
        recognition.current = null;
        setListening(false);
      }
    };

    r.onend = () => {
      if (recognition.current !== r || stoppingRef.current) return;
      // Chrome may end a recognition segment after silence. Restart while preserving
      // the answer and any interim text rather than clearing it.
      try { r.start(); }
      catch {
        recognition.current = null;
        setListening(false);
      }
    };

    recognition.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setListening(false);
      setError("Could not start speech recognition. Check microphone permission and try again.");
    }
  }, [lang, stopSpeaking]);

  useEffect(() => () => {
    const current = recognition.current;
    recognition.current = null;
    current?.abort();
    speechRun.current += 1;
    window.speechSynthesis?.cancel();
  }, []);

  return { speaking, listening, interim, error, speak, stopSpeaking, startListening, stopListening };
}
