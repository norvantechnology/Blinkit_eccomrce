'use client';

export default function PrescriptionsPage() {
  return (
    <div
      style={{
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: 734,
        padding: 10,
        background: '#ffffff',
      }}
    >
      <div
        style={{
          fontFamily: 'Okra, Helvetica',
          fontSize: 14,
          fontWeight: 400,
          lineHeight: '16.1px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 10,
          color: 'rgb(130, 130, 130)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/images/no-prescriptions.png"
          alt="no-prescriptions"
          style={{ width: 300, height: 300, display: 'block', objectFit: 'fill' }}
        />
        Nothing here yet 👀
      </div>
    </div>
  );
}
