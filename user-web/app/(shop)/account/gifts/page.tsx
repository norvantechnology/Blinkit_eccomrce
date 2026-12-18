'use client';

import { useState } from 'react';

export default function GiftsPage() {
  const [tab, setTab] = useState<'sent' | 'received'>('sent');

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'rgb(248, 249, 252)' }}>
      <div className="bk-gifts__sticky">
        <div
          role="tablist"
          aria-label="E-Gift Cards"
          style={{
            position: 'relative',
            display: 'flex',
            height: 48,
            width: '100%',
            backgroundColor: 'rgb(255, 255, 255)',
            overflowX: 'auto',
          }}
        >
          {(['sent', 'received'] as const).map((key) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                style={{
                  flex: 1,
                  position: 'relative',
                  display: 'flex',
                  height: '100%',
                  minWidth: 80,
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  padding: 0,
                  border: 0,
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    width: '80%',
                    padding: '0 0 8px',
                    textAlign: 'center',
                    fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                    fontSize: 15,
                    fontWeight: 500,
                    lineHeight: '17.25px',
                    color: 'rgb(105, 105, 105)',
                    boxSizing: 'border-box',
                    transform: key === 'received' ? 'translateX(-1px)' : undefined,
                  }}
                >
                  {key === 'sent' ? 'Sent' : 'Received'}
                </span>
              </button>
            );
          })}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              height: 4,
              width: '50%',
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
              backgroundColor: 'transparent',
              transition: 'transform 0.3s ease-in-out, width 0.3s ease-in-out',
              transform: tab === 'sent' ? 'translateX(0%)' : 'translateX(100%)',
            }}
          />
        </div>
      </div>

      <div style={{ padding: '0px 12px 48px', overflowY: 'scroll' }}>
        <div
          style={{
            borderStyle: 'solid',
            borderWidth: 1,
            borderColor: 'rgb(242, 244, 247)',
            height: 'auto',
          }}
        />
        <div style={{ padding: '24px 0px 0px', width: '100%' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              transform: 'translateX(-1px)',
            }}
          >
            <div
              style={{
                width: 210,
                height: 210,
                aspectRatio: '1 / 1',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/images/no-gifts.png"
                alt="No e-gift cards"
                width={210}
                height={210}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div
              style={{
                margin: 0,
                fontFamily: 'Okra, Helvetica',
                fontSize: 17,
                fontWeight: 600,
                lineHeight: '19.55px',
                color: 'rgb(31, 31, 31)',
                transform: 'translateX(0.5px)',
              }}
            >
              No e-gift cards to show here!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
