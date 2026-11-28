'use client';

import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { RefreshCw, Maximize2, Minimize2 } from 'lucide-react';
import { generateRotatingToken } from '@/lib/crypto';

interface RotatingQRCodeProps {
  sessionKeyHex: string;
  classCode: string;
}

export function RotatingQRCode({ sessionKeyHex, classCode }: RotatingQRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [token, setToken] = useState<string>('a9f03d42e811bc64');
  const [slot, setSlot] = useState<number>(() => Math.floor(Date.now() / 5000));
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Update token every 5 seconds using real Web Crypto HMAC-SHA256
  useEffect(() => {
    let isMounted = true;

    const updateToken = async () => {
      const currentSlot = Math.floor(Date.now() / 5000);
      setSlot(currentSlot);
      try {
        const freshToken = await generateRotatingToken(sessionKeyHex, currentSlot);
        if (isMounted) {
          setToken(freshToken);
        }
      } catch (err) {
        console.error('Error deriving rotating HMAC token:', err);
      }
    };

    updateToken();

    // 1-second countdown interval
    const interval = setInterval(() => {
      const now = Date.now();
      const rem = 5 - (Math.floor(now / 1000) % 5);
      setSecondsRemaining(rem === 0 ? 5 : rem);

      if (rem === 5) {
        updateToken();
      }
    }, 1000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [sessionKeyHex]);

  // Render QR Code onto canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const payload = JSON.stringify({
      cls: classCode,
      slt: slot,
      tok: token,
      v: 1,
    });

    QRCode.toCanvas(canvasRef.current, payload, {
      width: isFullscreen ? 380 : 220,
      margin: 2,
      color: {
        dark: '#111827',
        light: '#FFFFFF',
      },
    }).catch(console.error);
  }, [token, slot, classCode, isFullscreen]);

  return (
    <div
      className={`neo-box bg-white dark:bg-stone-900 p-5 flex flex-col items-center justify-between text-center transition-all ${
        isFullscreen ? 'fixed inset-4 z-50 p-8 shadow-2xl flex items-center justify-center' : ''
      }`}
    >
      {/* Top Header */}
      <div className="w-full flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-mono font-bold text-stone-800 dark:text-stone-200">
            PROXIMITY_BEACON (5s HMAC)
          </span>
        </div>
        <button
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 border border-stone-700"
          title={isFullscreen ? 'Exit Fullscreen' : 'Projector Fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* QR Code Canvas + 5-second countdown progress ring */}
      <div className="relative p-3 bg-white border-2 border-stone-900 shadow-neo-sm my-2">
        <canvas ref={canvasRef} className="block mx-auto" />

        {/* Floating countdown pill */}
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-amber-400 text-stone-950 px-3 py-0.5 border-2 border-stone-900 text-xs font-mono font-black flex items-center gap-1.5 shadow-sm">
          <RefreshCw className={`w-3.5 h-3.5 ${secondsRemaining === 5 ? 'animate-spin' : ''}`} />
          <span>ROTATES IN {secondsRemaining}s</span>
        </div>
      </div>

      {/* Token details */}
      <div className="w-full mt-5 space-y-1.5 font-mono text-xs">
        <div className="flex items-center justify-between bg-stone-100 dark:bg-stone-950 p-2 border border-stone-400 dark:border-stone-800">
          <span className="text-stone-500">Active Token:</span>
          <span className="font-bold text-amber-700 dark:text-amber-400 tracking-wider">
            {token}
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] text-stone-500">
          <span>Slot #{slot}</span>
          <span>Web Crypto HMAC-SHA256</span>
        </div>
      </div>
    </div>
  );
}
