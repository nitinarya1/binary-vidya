'use client';

import React, { useState, useRef, useEffect } from 'react';
import styles from './VideoPlayer.module.css';
import {
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Check,
  ArrowLeft,
  PictureInPicture2,
} from 'lucide-react';

interface VideoPlayerProps {
  src?: string;
  title?: string;
  poster?: string;
  onEnded?: () => void;
  autoPlay?: boolean;
  onBack?: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

// Custom 10s Rewind SVG with "10" centered inside curved arrow
const Rewind10Icon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
    <path d="M12 4a8 8 0 1 0 7.8 6.2" strokeLinecap="round" />
    <polyline points="12 1 12 5 8 5" strokeLinecap="round" strokeLinejoin="round" />
    <text
      x="12"
      y="15.2"
      fontSize="7.5"
      fontWeight="900"
      fill="currentColor"
      stroke="none"
      textAnchor="middle"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      10
    </text>
  </svg>
);

// Custom 10s Forward SVG with "10" centered inside curved arrow
const Forward10Icon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
    <path d="M12 4a8 8 0 1 1-7.8 6.2" strokeLinecap="round" />
    <polyline points="12 1 12 5 16 5" strokeLinecap="round" strokeLinejoin="round" />
    <text
      x="12"
      y="15.2"
      fontSize="7.5"
      fontWeight="900"
      fill="currentColor"
      stroke="none"
      textAnchor="middle"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      10
    </text>
  </svg>
);

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  title = 'Lesson video',
  poster,
  onEnded,
  autoPlay = false,
  onBack,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to detect YouTube URL
  const getYouTubeId = (url?: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const youtubeId = getYouTubeId(src);
  const activeVideoSrc = !youtubeId ? (src && src.trim().startsWith('http') ? src : '') : null;

  // Format time (mm:ss)
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const triggerToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 1800);
  };

  // Play / Pause Toggle
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Skip 10s
  const skip = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.min(
      Math.max(videoRef.current.currentTime + seconds, 0),
      duration || 99999
    );
    triggerToast(seconds > 0 ? '+10s' : '-10s');
  };

  // Volume Handlers
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = newVol === 0;
      setIsMuted(newVol === 0);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
    if (nextMuted) {
      triggerToast('Muted');
    } else {
      triggerToast(`Volume ${Math.round(volume * 100)}%`);
    }
  };

  // Playback Speed
  const changeSpeed = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
    triggerToast(`Speed ${speed}x`);
  };

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      } else if ((containerRef.current as any).webkitRequestFullscreen) {
        (containerRef.current as any).webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // Picture in picture miniplayer
  const togglePiP = async () => {
    try {
      if (videoRef.current && document.pictureInPictureEnabled) {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await videoRef.current.requestPictureInPicture();
        }
      } else {
        triggerToast('Picture-in-picture is not supported in this browser');
      }
    } catch (err) {
      triggerToast('Picture-in-picture is unavailable');
    }
  };

  // Listen to fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Update time and progress
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);

    if (videoRef.current.buffered.length > 0) {
      const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
      setBuffered((bufferedEnd / (videoRef.current.duration || 1)) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.volume = volume;
    if (autoPlay) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  // Scrubber seeking
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Mouse activity auto-hide controls
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        if (!showSpeedMenu) {
          setShowControls(false);
        }
      }, 2500);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['input', 'textarea'].includes((e.target as HTMLElement)?.tagName?.toLowerCase())) return;

      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        skip(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        skip(-10);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isMuted, volume, duration]);

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  // YouTube sources play in YouTube's own embedded player.
  if (youtubeId) {
    return (
      <div className={styles.playerContainer}>
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=${autoPlay ? 1 : 0}&rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className={styles.embedFrame}
        />
      </div>
    );
  }

  const playedPercent = duration ? (currentTime / duration) * 100 : 0;
  const controlsHidden = !showControls && isPlaying;

  return (
    <div
      ref={containerRef}
      className={styles.playerContainer}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onClick={() => setShowSpeedMenu(false)}
    >
      {statusToast && <div className={styles.statusToast}>{statusToast}</div>}

      {/* Title bar only in fullscreen, where the page header is out of view */}
      {isFullscreen && (
        <div
          className={`${styles.topBar} ${controlsHidden ? styles.controlsHidden : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          {onBack && (
            <button type="button" className={styles.iconBtn} onClick={onBack} aria-label="Back to My learning">
              <ArrowLeft size={20} />
            </button>
          )}
          <span className={styles.topTitle}>{title}</span>
        </div>
      )}

      <video
        ref={videoRef}
        src={activeVideoSrc || undefined}
        poster={poster}
        className={styles.videoElement}
        onClick={(e) => {
          e.stopPropagation();
          togglePlay();
        }}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => {
          setIsPlaying(false);
          onEnded?.();
        }}
        playsInline
      />

      {!activeVideoSrc ? (
        <div className={styles.noVideo}>The video for this lesson hasn&apos;t been added yet.</div>
      ) : (
        !isPlaying && (
          <div className={styles.centerOverlay}>
            <button
              type="button"
              className={styles.bigPlayBtn}
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              aria-label="Play"
            >
              <Play size={28} fill="currentColor" style={{ marginLeft: 3 }} />
            </button>
          </div>
        )
      )}

      <div
        className={`${styles.controls} ${controlsHidden ? styles.controlsHidden : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.progressContainer} onClick={handleSeek} role="presentation">
          <div className={styles.progressBuffered} style={{ width: `${buffered}%` }} />
          <div className={styles.progressPlayed} style={{ width: `${playedPercent}%` }}>
            <div className={styles.progressThumb} />
          </div>
        </div>

        <div className={styles.controlsRow}>
          <div className={styles.controlsGroup}>
            <button type="button" className={styles.iconBtn} onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>

            <button type="button" className={styles.iconBtn} onClick={() => skip(-10)} aria-label="Back 10 seconds">
              <Rewind10Icon size={20} />
            </button>

            <button type="button" className={styles.iconBtn} onClick={() => skip(10)} aria-label="Forward 10 seconds">
              <Forward10Icon size={20} />
            </button>

            <div className={styles.volumeWrapper}>
              <button type="button" className={styles.iconBtn} onClick={toggleMute} aria-label={isMuted ? 'Unmute' : 'Mute'}>
                {isMuted || volume === 0 ? <VolumeX size={19} /> : volume < 0.5 ? <Volume1 size={19} /> : <Volume2 size={19} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className={styles.volumeSlider}
                aria-label="Volume"
              />
            </div>

            <span className={styles.timeText}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className={styles.controlsGroup}>
            <div className={styles.menuAnchor}>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                aria-label="Playback speed"
                aria-expanded={showSpeedMenu}
              >
                <Settings size={18} />
              </button>

              {showSpeedMenu && (
                <div className={styles.menuPopup}>
                  <div className={styles.menuLabel}>Playback speed</div>
                  {SPEED_OPTIONS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      className={`${styles.menuItem} ${playbackSpeed === spd ? styles.menuItemActive : ''}`}
                      onClick={() => changeSpeed(spd)}
                    >
                      <span>{spd === 1 ? 'Normal' : `${spd}x`}</span>
                      {playbackSpeed === spd && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" className={styles.iconBtn} onClick={togglePiP} aria-label="Picture-in-picture">
              <PictureInPicture2 size={18} />
            </button>

            <button
              type="button"
              className={styles.iconBtn}
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
