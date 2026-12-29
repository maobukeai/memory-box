import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Keyboard, ScanLine } from 'lucide-react';
import jsQR from 'jsqr';
import { DecodedScanPayload, decodeScanPayload } from '@memory-box/core';
import { ModalSheet } from './UiParts';
import { loadImageFromFile } from '../ocr';

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement): Promise<Array<{ rawValue: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export const ScannerModal: React.FC<{
  onDetected: (payload: DecodedScanPayload) => void;
  onClose: () => void;
}> = ({ onDetected, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef(false);

  const [cameraState, setCameraState] = useState<'starting' | 'live' | 'unavailable'>('starting');
  const [cameraError, setCameraError] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [detectorMode, setDetectorMode] = useState<'native' | 'jsqr'>('jsqr');

  const emitResult = (raw: string) => {
    if (doneRef.current || !raw.trim()) return;
    doneRef.current = true;
    onDetected(decodeScanPayload(raw));
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId = 0;
    let active = true;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('unavailable');
        setCameraError('当前浏览器不支持实时摄像头扫码（非 HTTPS 或权限受限），可从相册选二维码图片或手动输入条码。');
        return;
      }

      let nativeDetector: BarcodeDetectorLike | null = null;
      if (typeof window !== 'undefined' && window.BarcodeDetector) {
        try {
          nativeDetector = new window.BarcodeDetector({
            formats: ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
          });
          setDetectorMode('native');
        } catch {
          nativeDetector = null;
        }
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        setCameraState('live');

        let lastTick = 0;
        const tick = async (ts: number) => {
          if (!active || doneRef.current) return;
          if (ts - lastTick > 220 && video && video.readyState >= 2) {
            lastTick = ts;
            try {
              if (nativeDetector) {
                const hits = await nativeDetector.detect(video);
                if (hits.length > 0 && hits[0].rawValue) {
                  emitResult(hits[0].rawValue);
                  return;
                }
              } else {
                const canvas = canvasRef.current;
                if (canvas && video.videoWidth > 0) {
                  const w = Math.min(640, video.videoWidth);
                  const h = Math.round((video.videoHeight / video.videoWidth) * w);
                  canvas.width = w;
                  canvas.height = h;
                  const ctx = canvas.getContext('2d', { willReadFrequently: true });
                  if (ctx) {
                    ctx.drawImage(video, 0, 0, w, h);
                    const imgData = ctx.getImageData(0, 0, w, h);
                    const qr = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
                    if (qr?.data) {
                      emitResult(qr.data);
                      return;
                    }
                  }
                }
              }
            } catch {
              // ignore frame read error
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        if (!active) return;
        setCameraState('unavailable');
        setCameraError(
          err instanceof Error
            ? `无法打开摄像头（${err.name}），请从相册选图或手动输入条码。`
            : '无法打开摄像头，请从相册选图或手动输入条码。'
        );
      }
    }

    start();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleAlbumFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageFromFile(file);
      const canvas = document.createElement('canvas');
      const maxDim = 1024;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, width, height);

      if (typeof window !== 'undefined' && window.BarcodeDetector) {
        try {
          const bd = new window.BarcodeDetector({
            formats: ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
          });
          const hits = await bd.detect(canvas);
          if (hits.length > 0 && hits[0].rawValue) {
            emitResult(hits[0].rawValue);
            return;
          }
        } catch {
          // fall back to jsqr
        }
      }

      const imgData = ctx.getImageData(0, 0, width, height);
      const qr = jsQR(imgData.data, width, height);
      if (qr?.data) {
        emitResult(qr.data);
      } else {
        setCameraError('未在图片中识别出二维码或条形码，请换清晰图片或手动输入。');
      }
    } catch {
      setCameraError('图片读取失败');
    }
  };

  return (
    <ModalSheet title="扫码 · 箱贴二维码 / 商品条码" onClose={onClose} maxHeight="88dvh">
      <div className="scanner-stage">
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} hidden />
        {cameraState === 'live' && <div className="scanner-reticle" />}
        {cameraState !== 'live' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 'var(--space-5)',
              textAlign: 'center',
              color: 'var(--ink-2)',
              gap: 'var(--space-2)',
            }}
          >
            {cameraState === 'starting' ? <Camera size={24} /> : <ScanLine size={24} />}
            <div style={{ fontSize: 13 }}>
              {cameraState === 'starting' ? '正在启动摄像头…' : cameraError}
            </div>
          </div>
        )}
      </div>

      <div className="muted-sm mb-3" style={{ textAlign: 'center' }}>
        {cameraState === 'live'
          ? detectorMode === 'native'
            ? '支持扫描箱贴二维码（直达位置）与商品条形码（查库存/预填录入）'
            : '当前浏览器支持实时扫描箱贴二维码；商品条码可用相册选图或下方手动输入'
          : '提示：浏览器调用实时摄像头通常需要 HTTPS 环境（如 GitHub Pages / PWA）'}
      </div>

      <div className="mb-3">
        <button type="button" className="btn btn-soft btn-block" onClick={() => fileRef.current?.click()}>
          <ImagePlus size={16} />
          从相册图片识别二维码 / 条码
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAlbumFile} />
      </div>

      <div className="divider" />

      <div className="field" style={{ marginBottom: 0 }}>
        <label>手动输入商品条形码或位置码</label>
        <div className="row-center">
          <input
            className="input mono"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="例如：6903148271234"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && manualInput.trim()) {
                e.preventDefault();
                emitResult(manualInput);
              }
            }}
          />
          <button
            type="button"
            className="btn btn-primary"
            style={{ flexShrink: 0 }}
            onClick={() => manualInput.trim() && emitResult(manualInput)}
          >
            <Keyboard size={15} />
            确认
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
