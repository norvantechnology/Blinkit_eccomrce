'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n/messages';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onsoundstart: (() => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function localeToSpeechLang(locale?: Locale): string {
  if (locale === 'hi') return 'hi-IN';
  if (locale === 'gu') return 'gu-IN';
  return 'en-IN';
}

export function useVoiceSearch(options: {
  locale?: Locale;
  onInterim?: (text: string) => void;
  onResult: (text: string) => void;
}) {
  const { locale, onInterim, onResult } = options;
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onInterimRef = useRef(onInterim);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onInterimRef.current = onInterim;
  }, [onInterim]);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
    setSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        /* ignore */
      }
      recognitionRef.current = null;
    };
  }, []);

  const start = useCallback(() => {
    setError('');
    setTranscript('');
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError('Voice search is not supported in this browser.');
      return;
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      /* ignore */
    }

    const rec = new Ctor();
    rec.lang = localeToSpeechLang(locale);
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    rec.onstart = () => {
      setListening(true);
      setSpeaking(false);
      setError('');
    };

    rec.onsoundstart = () => {
      setSpeaking(true);
    };

    rec.onspeechstart = () => {
      setSpeaking(true);
    };

    rec.onspeechend = () => {
      setSpeaking(false);
    };

    rec.onresult = (ev) => {
      let interimText = '';
      let finalText = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const phrase = res?.[0]?.transcript || '';
        if (res?.isFinal) {
          finalText += phrase;
        } else {
          interimText += phrase;
        }
      }
      const cleanInterim = interimText.trim();
      const cleanFinal = finalText.trim();
      if (cleanInterim) {
        setSpeaking(true);
        setTranscript(cleanInterim);
        onInterimRef.current?.(cleanInterim);
      }
      if (cleanFinal) {
        setTranscript(cleanFinal);
        onResultRef.current(cleanFinal);
        setListening(false);
        setSpeaking(false);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setError('Microphone permission denied. Please allow mic access.');
      } else if (ev.error === 'no-speech') {
        setError('No speech detected. Please try again.');
      } else if (ev.error === 'aborted') {
        setError('');
      } else {
        setError('Voice search failed. Please try again.');
      }
      setListening(false);
      setSpeaking(false);
    };

    rec.onend = () => {
      setListening(false);
      setSpeaking(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
      setError('Could not start microphone.');
    }
  }, [locale]);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
    } else {
      start();
    }
  }, [listening, start, stop]);

  return { listening, speaking, transcript, error, clearError: () => setError(''), start, stop, toggle };
}
