'use client';

import { useEffect, useRef, useState } from 'react';
import { AlbumIcon } from './NavIcons';

type FacingMode = 'environment' | 'user';

export function InAppCameraModal({
  onCapture,
  onFallbackAlbum,
  onClose,
}: {
  onCapture: (file: File) => void;
  onFallbackAlbum?: () => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewUrlRef = useRef<string>('');
  const [facing, setFacing] = useState<FacingMode>('environment');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [captured, setCaptured] = useState<{ file: File; url: string } | null>(null);
  const [shutterFlash, setShutterFlash] = useState(false);

  function stopStream() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  function revokePreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      stopStream();
      setStatus('loading');
      setErrorMsg('');

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setStatus('error');
          setErrorMsg('当前浏览器不支持网页内拍照，请改用「从相册选」');
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
        });

        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        if (!cancelled) setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        const name = (err as Error)?.name || '';
        setStatus('error');
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg('未获得相机权限，请在浏览器设置中允许访问相机，或改用「从相册选」');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMsg('未检测到可用摄像头，请改用「从相册选」');
        } else {
          setErrorMsg('无法启动相机（可能被其他应用占用），请重试或改用「从相册选」');
        }
      }
    }

    if (!captured) {
      void startCamera();
    }

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facing, captured]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopStream();
        revokePreview();
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopStream();
      revokePreview();
    };
  }, [onClose]);

  function handleShutter() {
    const video = videoRef.current;
    if (!video || status !== 'ready' || video.videoWidth === 0 || video.videoHeight === 0) return;

    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 140);

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    // Cap long edge at 1920px so mobile memory stays very light
    const maxEdge = 1920;
    const scale = Math.min(1, maxEdge / Math.max(vw, vh));
    const tw = Math.round(vw * scale);
    const th = Math.round(vh * scale);

    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facing === 'user') {
      ctx.translate(tw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, tw, th);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        revokePreview();
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        stopStream();
        setCaptured({ file, url });
      },
      'image/jpeg',
      0.9
    );
  }

  function handleRetake() {
    revokePreview();
    setCaptured(null);
  }

  function handleUse() {
    if (!captured) return;
    const file = captured.file;
    stopStream();
    revokePreview();
    onCapture(file);
  }

  function handleClose() {
    stopStream();
    revokePreview();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[75] bg-black text-white flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="拍照"
    >
      {/* Top bar */}
      <div className="shrink-0 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)_+_0.75rem)] pb-3 z-10 bg-gradient-to-b from-black/60 to-transparent">
        <button
          type="button"
          onClick={handleClose}
          aria-label="关闭相机"
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white/90 hover:bg-black/60 active:scale-95 transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <span className="text-[11px] tracking-[0.2em] uppercase text-white/70 font-display">
          {captured ? 'PREVIEW' : facing === 'environment' ? 'BACK' : 'SELFIE'}
        </span>

        {!captured ? (
          <button
            type="button"
            onClick={() => setFacing(f => (f === 'environment' ? 'user' : 'environment'))}
            aria-label="切换前后摄像头"
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white/90 hover:bg-black/60 active:scale-95 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M20 7h-3l-1.5-2h-7L7 7H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z" />
              <path d="M9.5 13a2.5 2.5 0 0 1 4.6-1.3M14.5 13a2.5 2.5 0 0 1-4.6 1.3" />
              <path d="M14.2 10.6v1.4h-1.4M9.8 15.4V14h1.4" />
            </svg>
          </button>
        ) : (
          <div className="w-10 h-10" />
        )}
      </div>

      {/* Viewfinder / Preview */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-black">
        {captured ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={captured.url}
            alt="拍摄预览"
            className="w-full h-full object-contain"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`w-full h-full object-cover transition-opacity duration-200 ${status === 'ready' ? 'opacity-100' : 'opacity-0'} ${facing === 'user' ? 'scale-x-[-1]' : ''}`}
            />

            {status === 'loading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/70">
                <svg className="w-7 h-7 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" />
                  <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z" />
                </svg>
                <span className="text-xs">正在启动相机…</span>
              </div>
            )}

            {status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
                <p className="text-sm text-white/85 leading-relaxed">{errorMsg}</p>
                {onFallbackAlbum && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onFallbackAlbum();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black text-xs font-semibold active:scale-95 transition-transform"
                  >
                    <AlbumIcon className="w-4 h-4" />
                    <span>从相册选图</span>
                  </button>
                )}
              </div>
            )}

            {shutterFlash && (
              <div className="pointer-events-none absolute inset-0 bg-white/80" />
            )}
          </>
        )}
      </div>

      {/* Bottom controls */}
      <div className="shrink-0 px-6 pt-5 pb-[calc(env(safe-area-inset-bottom)_+_1.5rem)] bg-gradient-to-t from-black/80 to-black/30">
        {captured ? (
          <div className="flex items-center justify-between max-w-xs mx-auto gap-4">
            <button
              type="button"
              onClick={handleRetake}
              className="flex-1 h-11 rounded-full bg-white/15 border border-white/25 text-white text-sm font-medium active:scale-95 transition-transform"
            >
              重拍
            </button>
            <button
              type="button"
              onClick={handleUse}
              className="flex-1 h-11 rounded-full text-white text-sm font-semibold active:scale-95 transition-transform"
              style={{
                background: 'linear-gradient(135deg, var(--lm-accent), var(--lm-accent-deep))',
              }}
            >
              使用这张
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between max-w-xs mx-auto">
            {onFallbackAlbum ? (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onFallbackAlbum();
                }}
                aria-label="从相册选图"
                className="w-11 h-11 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-white/90 active:scale-95 transition-transform"
              >
                <AlbumIcon className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-11 h-11" />
            )}

            <button
              type="button"
              disabled={status !== 'ready'}
              onClick={handleShutter}
              aria-label="快门拍照"
              className="w-[72px] h-[72px] rounded-full border-[3.5px] border-white p-1 flex items-center justify-center disabled:opacity-40 active:scale-95 transition-transform"
            >
              <span className="w-full h-full rounded-full bg-white block" />
            </button>

            <div className="w-11 h-11" />
          </div>
        )}
      </div>
    </div>
  );
}
