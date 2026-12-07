/**
 * pages/qr/[qr_token].jsx
 *
 * PUBLIC — no auth required.
 * Customer scans QR code → lands here → we create a ReviewRequest on the fly
 * → redirect to the existing /r/[token] review flow.
 */
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import api from '../../lib/api';

export default function QrRedirect() {
  const router = useRouter();
  const { qr_token, t, staff } = router.query;
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!qr_token) return;
    var params = [];
    if (t) params.push('template=' + encodeURIComponent(t));
    if (staff) params.push('staff=' + encodeURIComponent(staff));
    var url = '/r/qr/' + qr_token + (params.length ? '?' + params.join('&') : '');
    api.get(url)
      .then(function(res) {
        router.replace('/r/' + res.data.data.token);
      })
      .catch(function() {
        setError('This QR code is invalid or has been deactivated. Please ask the business for help.');
      });
  }, [qr_token, t, staff]);

  return (
    <>
      <Head>
        <title>GroX</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="min-h-screen flex flex-col items-center justify-center p-5" style={{ background: 'linear-gradient(135deg,#7C3AED 0%,#4F46E5 100%)' }}>
        {!error ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 rounded-full border-4 border-white/30 border-t-white animate-spin" />
            <p className="text-sm text-white/70">Loading your review page...</p>
          </div>
        ) : (
          <div className="text-center max-w-sm bg-white rounded-3xl shadow-2xl p-8 animate-scale-in">
            <p className="text-5xl mb-4">{"\uD83D\uDD17"}</p>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Invalid QR Code</h1>
            <p className="text-gray-500 text-sm">{error}</p>
          </div>
        )}
      </div>
    </>
  );
}