'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export function VoiceSearchModal({
  open,
  listening,
  speaking,
  transcript,
  error,
  onRetry,
  onClose,
}: {
  open: boolean;
  listening: boolean;
  speaking?: boolean;
  transcript: string;
  error: string;
  onRetry: () => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const isActivelySpeaking = Boolean(speaking || transcript);
  const statusLabel = error
    ? 'Didn’t catch that'
    : isActivelySpeaking
      ? 'Listening…'
      : listening
        ? 'Speak now'
        : 'Tap mic to speak';

  return createPortal(
    <div
      className="bk-voice-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Voice search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bk-voice-card">
        <button
          type="button"
          className="bk-voice-overlay__close"
          aria-label="Close voice search"
          onClick={onClose}
        >
          ×
        </button>

        <div className="bk-voice-overlay__body">
          <p className="bk-voice-overlay__status">{statusLabel}</p>

          <div className="bk-voice-overlay__stage">
            {listening ? (
              <>
                <span
                  className={`bk-voice-overlay__ring is-1${isActivelySpeaking ? ' is-speaking' : ''}`}
                  aria-hidden="true"
                />
                <span
                  className={`bk-voice-overlay__ring is-2${isActivelySpeaking ? ' is-speaking' : ''}`}
                  aria-hidden="true"
                />
              </>
            ) : null}
            <button
              type="button"
              className={`bk-voice-overlay__circle${listening ? ' is-listening' : ''}${isActivelySpeaking ? ' is-speaking' : ''}${error ? ' is-error' : ''}`}
              aria-label={listening ? 'Stop listening' : 'Start listening'}
              onClick={listening ? onClose : onRetry}
            >
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </button>
          </div>

          <p className={`bk-voice-overlay__transcript${error ? ' is-error' : ''}${transcript ? ' has-text' : ''}`}>
            {error || transcript || 'Try saying “Amul Milk”, “Fresh Tomatoes”, “Atta”…'}
          </p>

          {error ? (
            <button type="button" className="bk-voice-overlay__retry" onClick={onRetry}>
              Try again
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
