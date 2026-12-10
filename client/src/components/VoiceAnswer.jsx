import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Volume2, Send, RotateCcw, Sparkles } from "lucide-react";
import api, { errorMessage } from "../api";
import useSpeech from "../hooks/useSpeech";

const MIN = 10;
const MAX = 5000;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const wordCount = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

// Records the microphone next to the browser's live recognition. The recording is sent to the
// server for a much more accurate transcript whenever the speaker pauses or submits.
function useRecorder(orbRef) {
  const recorder = useRef(null);
  const chunks = useRef([]);
  const stream = useRef(null);
  const audio = useRef(null);
  const frame = useRef(0);

  const stopMeter = () => {
    cancelAnimationFrame(frame.current);
    audio.current?.close().catch(() => {});
    audio.current = null;
    orbRef.current?.style.setProperty("--level", "0");
  };

  const start = async () => {
    try {
      if (recorder.current?.state === "paused") return recorder.current.resume();
      if (recorder.current) return undefined;
      if (typeof MediaRecorder === "undefined") return undefined;
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream.current, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 32000 });
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.start(1000);
      recorder.current = rec;

      // Level meter so the orb reacts to the voice
      audio.current = new AudioContext();
      const analyser = audio.current.createAnalyser();
      analyser.fftSize = 256;
      audio.current.createMediaStreamSource(stream.current).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
        orbRef.current?.style.setProperty("--level", String(Math.min(1, peak / 60)));
        frame.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      recorder.current = null; // the live transcript still works without a recording
    }
    return undefined;
  };

  const pause = () => {
    if (recorder.current?.state === "recording") recorder.current.pause();
    orbRef.current?.style.setProperty("--level", "0");
  };

  const release = () => {
    try {
      if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    } catch {
      /* already stopped */
    }
    recorder.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    stopMeter();
  };

  const blob = () => {
    if (!chunks.current.length) return null;
    const type = recorder.current?.mimeType || chunks.current[0].type || "audio/webm";
    return new Blob(chunks.current, { type });
  };

  const size = () => chunks.current.length;
  return { start, pause, release, blob, size };
}

export default function VoiceAnswer({ sessionId, question, role, autoStart, onBegin, onSaved }) {
  const [language, setLanguage] = useState(() => localStorage.getItem("vivaquo_speech_language") || "en-IN");
  const { speaking, listening, interim, error, speak, stopSpeaking, startListening, stopListening } = useSpeech(language);
  const [answer, setAnswer] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [enhanced, setEnhanced] = useState(false);
  const [saveError, setSaveError] = useState("");
  const answerRef = useRef("");
  const orbRef = useRef(null);
  const recorder = useRecorder(orbRef);
  const edited = useRef(false); // the user changed the text by hand
  const refinedAt = useRef(-1); // number of recorded chunks the last transcript covered
  const sttOff = useRef(false); // server transcription is not available
  const everSpoke = useRef(false);

  const update = (next) => {
    answerRef.current = next.slice(0, MAX);
    setAnswer(answerRef.current);
  };

  const listen = () => {
    startListening((phrase) => {
      update(`${answerRef.current} ${phrase}`.trim());
    });
    recorder.start();
  };

  // Replaces the live text with the server transcript of the whole recording
  const refine = async () => {
    const size = recorder.size();
    if (sttOff.current || !size || size === refinedAt.current || edited.current) return;
    const audio = recorder.blob();
    if (!audio || audio.size < 3000) return;
    setPolishing(true);
    try {
      const body = new FormData();
      body.append("audio", audio, "answer.webm");
      body.append("role", role || "");
      const { data } = await api.post("/transcribe", body, { timeout: 75000 });
      refinedAt.current = size;
      const live = answerRef.current;
      // Keep the live text if the server result looks incomplete
      if (data.text && wordCount(data.text) >= wordCount(live) * 0.6) {
        update(data.text);
        setEnhanced(true);
      }
    } catch (err) {
      if ([501, 503].includes(err.response?.status) || err.response?.status === 404) sttOff.current = true;
    } finally {
      setPolishing(false);
    }
  };

  const pauseAnswer = async () => {
    await stopListening();
    recorder.pause();
    await refine();
  };

  const ask = () => {
    onBegin();
    stopListening();
    speak(question.text, listen);
  };

  // The question is read aloud and the microphone opens by itself, no "are you ready" step
  useEffect(() => {
    let fallback;
    if (autoStart) {
      speak(question.text, listen);
      // If the browser blocked the voice, still open the microphone
      fallback = setTimeout(() => {
        if (!everSpoke.current) listen();
      }, 3500);
    }
    return () => {
      clearTimeout(fallback);
      stopSpeaking();
      recorder.release();
    };
    // Runs once per question: the parent gives this component a key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (speaking) everSpoke.current = true;
  }, [speaking]);

  useEffect(() => {
    if (!listening) return undefined;
    const timer = setInterval(() => setSeconds((s) => Math.min(s + 1, 900)), 1000);
    return () => clearInterval(timer);
  }, [listening]);

  const submit = async (skip) => {
    stopSpeaking();
    setSaveError("");
    setSaving(true);
    await stopListening();
    recorder.pause();
    if (!skip) await refine();
    try {
      const { data } = await api.post(`/sessions/${sessionId}/answers`, {
        questionId: question.id,
        answer: skip ? "I don't know the answer to this question." : answerRef.current,
        seconds: skip ? undefined : seconds || undefined,
      });
      recorder.release();
      onSaved(data);
    } catch (err) {
      setSaveError(errorMessage(err));
      setSaving(false);
    }
  };

  const state = saving ? "thinking" : speaking ? "speaking" : listening ? "listening" : "idle";
  const status = {
    thinking: polishing ? "Polishing your transcript..." : "Your interviewer is thinking...",
    speaking: "Your interviewer is speaking...",
    listening: "Listening. Speak your answer.",
    idle: polishing ? "Polishing your transcript..." : answer ? "Paused. Continue speaking or submit." : "Press Start when you are ready to answer.",
  }[state];
  const canSubmit = !saving && `${answer} ${interim}`.trim().length >= MIN;

  return (
    <div className="voice">
      <div ref={orbRef} className={`voice-orb ${state}`}>
        <span className="orb-ring" />
        <span className="orb-ring delay" />
        <div className="orb-core">{speaking ? <Volume2 size={34} /> : <Mic size={34} />}</div>
      </div>
      <p className="voice-status" role="status">{status}</p>
      <p className="muted voice-meta">
        <span className="timer">{clock(seconds)}</span>
        <span>{wordCount(`${answer} ${interim}`)} words</span>
        {enhanced && <span className="enhanced"><Sparkles size={13} /> Enhanced transcript</span>}
      </p>

      <div className="voice-buttons">
        <button className="btn btn-secondary" onClick={ask} disabled={saving || polishing}>
          <RotateCcw size={16} /> {autoStart || answer ? "Repeat question" : "Hear question"}
        </button>
        {listening ? (
          <button className="btn btn-secondary" onClick={pauseAnswer}>
            <Pause size={16} /> Pause
          </button>
        ) : (
          <button
            className="btn btn-secondary"
            onClick={() => {
              onBegin();
              listen();
            }}
            disabled={saving || polishing}
          >
            <Mic size={16} /> {answer ? "Continue speaking" : "Start answering"}
          </button>
        )}
        <button className="btn btn-primary" onClick={() => submit(false)} disabled={!canSubmit}>
          <Send size={16} /> {saving ? "Please wait..." : "Submit answer"}
        </button>
      </div>

      <div className="voice-language">
        <label htmlFor="speech-language">Accent</label>
        <select
          id="speech-language"
          value={language}
          disabled={listening}
          onChange={(e) => {
            setLanguage(e.target.value);
            localStorage.setItem("vivaquo_speech_language", e.target.value);
          }}
        >
          <option value="en-IN">English (India)</option>
          <option value="en-US">English (US)</option>
          <option value="en-GB">English (UK)</option>
        </select>
        <button type="button" className="link-button" disabled={saving} onClick={() => submit(true)}>
          I don't know, next question
        </button>
      </div>

      {(error || saveError) && <p className="form-error" role="alert">{error || saveError}</p>}

      {(answer || interim) && (
        <div className="form transcript">
          <label htmlFor="transcript">Your answer (edit any mistakes before submitting)</label>
          <textarea
            id="transcript"
            rows={5}
            value={answer}
            readOnly={listening}
            onChange={(e) => {
              edited.current = true;
              update(e.target.value);
            }}
          />
          {interim && <small className="muted">Hearing: {interim}</small>}
        </div>
      )}
    </div>
  );
}
