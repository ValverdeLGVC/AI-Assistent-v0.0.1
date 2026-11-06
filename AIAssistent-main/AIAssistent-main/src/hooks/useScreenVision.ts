import { useState, useRef, useEffect, useCallback } from 'react';

export function useScreenVision() {
  const [isEyeOpen, setIsEyeOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSnapshotPreview, setLastSnapshotPreview] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize hidden video element for frame extraction
  useEffect(() => {
    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    videoRef.current = video;

    const canvas = document.createElement('canvas');
    canvasRef.current = canvas;

    return () => {
      stopScreenCapture();
    };
  }, []);

  // Stop screen stream completely (eye closed)
  const stopScreenCapture = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Erro ao fechar track:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsEyeOpen(false);
    setIsCapturing(false);
    setError(null);
  }, []);

  // Start screen stream (eye open)
  const startScreenCapture = useCallback(async (): Promise<boolean> => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      const msg = 'Seu navegador não suporta compartilhamento de tela (getDisplayMedia). Utilize Chrome, Edge, Firefox ou Opera no Desktop.';
      setError(msg);
      setIsEyeOpen(false);
      return false;
    }

    try {
      setIsCapturing(true);
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor',
          // @ts-ignore - modern property
          cursor: 'always',
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Handle user clicking native "Stop sharing" button in browser bar
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          stopScreenCapture();
        };
      }

      setIsEyeOpen(true);
      setIsCapturing(false);

      // Take first initial snapshot for quick preview
      setTimeout(() => {
        captureCurrentFrame();
      }, 500);

      return true;
    } catch (err: any) {
      console.warn('Compartilhamento de tela cancelado ou negado:', err);
      setIsCapturing(false);
      setIsEyeOpen(false);
      if (err.name !== 'NotAllowedError') {
        setError(err.message || 'Não foi possível acessar a tela.');
      }
      return false;
    }
  }, [stopScreenCapture]);

  // Toggle eye
  const toggleEye = useCallback(async () => {
    if (isEyeOpen) {
      stopScreenCapture();
    } else {
      await startScreenCapture();
    }
  }, [isEyeOpen, startScreenCapture, stopScreenCapture]);

  // Capture instantaneous snapshot as Base64 JPEG
  const captureCurrentFrame = useCallback((): string | null => {
    if (!isEyeOpen || !streamRef.current || !videoRef.current || !canvasRef.current) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    // Scale down slightly if 4K to optimize speed and stay within free tier token limits
    let width = video.videoWidth;
    let height = video.videoHeight;
    const MAX_DIM = 1280;

    if (width > MAX_DIM || height > MAX_DIM) {
      if (width > height) {
        height = Math.round((height * MAX_DIM) / width);
        width = MAX_DIM;
      } else {
        width = Math.round((width * MAX_DIM) / height);
        height = MAX_DIM;
      }
    }

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, width, height);

    try {
      // JPEG with 0.8 quality provides sharp readable text while keeping payload compact
      const base64Data = canvas.toDataURL('image/jpeg', 0.82);
      setLastSnapshotPreview(base64Data);
      return base64Data;
    } catch (e) {
      console.error('Erro ao converter frame para base64:', e);
      return null;
    }
  }, [isEyeOpen]);

  return {
    isEyeOpen,
    isCapturing,
    error,
    lastSnapshotPreview,
    startScreenCapture,
    stopScreenCapture,
    toggleEye,
    captureCurrentFrame,
    stream: streamRef.current
  };
}
