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
  MoreVertical,
  Paperclip,
  Star,
  AlertTriangle,
  MessageSquare,
  FileText,
  Tv,
  X,
  Download,
  Send,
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
const QUALITY_OPTIONS = ['Auto (1080p)', '1080p HD', '720p HD', '480p SD', '360p'];

// High quality reliable technical stream for placeholder/demo videos
const DEFAULT_FALLBACK_VIDEO = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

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
  title = 'Interactive Video Lecture',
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
  const [quality, setQuality] = useState('Auto (1080p)');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  // Popups & Modal States
  const [showTopMenu, setShowTopMenu] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [ratingVal, setRatingVal] = useState(5);
  const [showReport, setShowReport] = useState(false);
  const [reportText, setReportText] = useState('');
  const [showDoubts, setShowDoubts] = useState(false);
  const [doubtInput, setDoubtInput] = useState('');
  const [showNotes, setShowNotes] = useState(false);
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
    triggerToast(`Speed: ${speed}x`);
  };

  // Quality Selection
  const changeQuality = (q: string) => {
    setQuality(q);
    setShowQualityMenu(false);
    triggerToast(`Quality: ${q}`);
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
        triggerToast('PiP not supported on this browser');
      }
    } catch (err) {
      triggerToast('Miniplayer unavailable');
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
        if (!showTopMenu && !showSpeedMenu && !showQualityMenu) {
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

  // RENDER YOUTUBE IFRAME (if YouTube source)
  if (youtubeId) {
    return (
      <div className={styles.playerContainer} style={{ background: '#000' }}>
        <div className={styles.topHeaderOverlay}>
          {onBack && (
            <button type="button" className={styles.topBackBtn} onClick={onBack} title="Back">
              <ArrowLeft size={22} />
            </button>
          )}
          <h4 className={styles.topLectureTitle}>{title}</h4>
        </div>
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=${autoPlay ? 1 : 0}&rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      </div>
    );
  }

  const playedPercent = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className={styles.playerContainer}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onClick={() => {
        setShowTopMenu(false);
        setShowSpeedMenu(false);
        setShowQualityMenu(false);
      }}
    >
      {/* Toast Notification */}
      {statusToast && <div className={styles.statusToast}>{statusToast}</div>}

      {/* TOP HEADER OVERLAY (Back Arrow on Left, Title, 3-Dots on Right) */}
      <div
        className={`${styles.topHeaderOverlay} ${!showControls && isPlaying ? styles.controlsHidden : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.topHeaderLeft}>
          {onBack ? (
            <button type="button" className={styles.topBackBtn} onClick={onBack} title="Back to Lectures">
              <ArrowLeft size={20} />
            </button>
          ) : (
            <div style={{ width: 4 }} />
          )}
          <h4 className={styles.topLectureTitle}>{title}</h4>
        </div>

        <div className={styles.topHeaderRight}>
          <button
            type="button"
            className={styles.topMenuBtn}
            onClick={() => setShowTopMenu(!showTopMenu)}
            title="Lecture Options"
          >
            <MoreVertical size={20} />
          </button>

          {/* 3-Dot Popup Menu (Matches exact screenshot: Attachments, Rating, Report) */}
          {showTopMenu && (
            <div className={styles.topDropdownMenu}>
              <button
                type="button"
                className={styles.topDropdownItem}
                onClick={() => {
                  setShowTopMenu(false);
                  setShowAttachments(true);
                }}
              >
                <Paperclip size={15} />
                <span>Attachments</span>
              </button>

              <button
                type="button"
                className={styles.topDropdownItem}
                onClick={() => {
                  setShowTopMenu(false);
                  setShowRating(true);
                }}
              >
                <Star size={15} />
                <span>Rating</span>
              </button>

              <button
                type="button"
                className={styles.topDropdownItem}
                onClick={() => {
                  setShowTopMenu(false);
                  setShowReport(true);
                }}
              >
                <AlertTriangle size={15} />
                <span>Report</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Core HTML5 Video Element */}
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

      {/* Center Big Play Button Overlay */}
      {!isPlaying && (
        <div className={styles.centerPlayOverlay}>
          <button
            type="button"
            className={styles.bigPlayBtn}
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            title="Play Lecture"
          >
            <Play size={30} fill="#ffffff" style={{ marginLeft: '4px' }} />
          </button>
        </div>
      )}

      {/* BOTTOM CONTROLS OVERLAY */}
      <div
        className={`${styles.controlsWrapper} ${!showControls && isPlaying ? styles.controlsHidden : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Time Text displayed on top-left of seekbar (e.g. 12:52 / 23:24 matching screenshot) */}
        <div className={styles.timeRow}>
          <span className={styles.timeText}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        {/* Full-width Scrubber Progress Bar (Purple line matching screenshot) */}
        <div className={styles.progressContainer} onClick={handleSeek} title="Seek">
          <div className={styles.progressBuffered} style={{ width: `${buffered}%` }} />
          <div className={styles.progressPlayed} style={{ width: `${playedPercent}%` }}>
            <div className={styles.progressThumb} />
          </div>
        </div>

        {/* Controls Buttons Row below scrubber */}
        <div className={styles.controlsRow}>
          {/* Left Controls: Play/Pause, Rewind 10s, Forward 10s, Volume */}
          <div className={styles.controlsGroupLeft}>
            {/* Play/Pause */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={togglePlay}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={20} fill="#ffffff" /> : <Play size={20} fill="#ffffff" />}
            </button>

            {/* Rewind 10s */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => skip(-10)}
              title="Rewind 10 seconds"
            >
              <Rewind10Icon size={20} />
            </button>

            {/* Forward 10s */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => skip(10)}
              title="Forward 10 seconds"
            >
              <Forward10Icon size={20} />
            </button>

            {/* Volume Control */}
            <div className={styles.volumeWrapper}>
              <button
                type="button"
                className={styles.controlBtn}
                onClick={toggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX size={19} color="#f87171" />
                ) : volume < 0.5 ? (
                  <Volume1 size={19} />
                ) : (
                  <Volume2 size={19} />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className={styles.volumeSlider}
                title="Adjust Volume"
              />
            </div>
          </div>

          {/* Right Controls: Chat, Miniplayer, Notes, Settings, Fullscreen */}
          <div className={styles.controlsGroupRight}>
            {/* Doubts / Chat */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => setShowDoubts(!showDoubts)}
              title="Ask a Doubt / Chat"
            >
              <MessageSquare size={18} />
            </button>

            {/* Miniplayer (Picture-in-Picture) */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={togglePiP}
              title="Picture in Picture Miniplayer"
            >
              <Tv size={18} />
            </button>

            {/* Notes / Document */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => setShowNotes(!showNotes)}
              title="Lecture Notes & Summary"
            >
              <FileText size={18} />
            </button>

            {/* Settings (Speed & Quality) */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className={styles.controlBtn}
                onClick={() => {
                  setShowSpeedMenu(!showSpeedMenu);
                  setShowQualityMenu(false);
                }}
                title="Settings (Speed & Quality)"
              >
                <Settings size={18} />
              </button>

              {showSpeedMenu && (
                <div className={styles.menuPopup}>
                  <div style={{ fontSize: '10px', color: 'var(--text-light)', fontWeight: 800, padding: '4px 8px', textTransform: 'uppercase' }}>
                    Playback Speed
                  </div>
                  {SPEED_OPTIONS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      className={`${styles.menuItem} ${playbackSpeed === spd ? styles.menuItemActive : ''}`}
                      onClick={() => changeSpeed(spd)}
                    >
                      <span>{spd === 1 ? '1x (Normal)' : `${spd}x`}</span>
                      {playbackSpeed === spd && <Check size={14} />}
                    </button>
                  ))}
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', margin: '4px 0' }} />
                  <div style={{ fontSize: '10px', color: 'var(--text-light)', fontWeight: 800, padding: '4px 8px', textTransform: 'uppercase' }}>
                    Quality
                  </div>
                  {QUALITY_OPTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`${styles.menuItem} ${quality === q ? styles.menuItemActive : ''}`}
                      onClick={() => changeQuality(q)}
                    >
                      <span>{q}</span>
                      {quality === q && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fullscreen */}
            <button
              type="button"
              className={styles.controlBtn}
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* ATTACHMENTS MODAL */}
      {showAttachments && (
        <div className={styles.playerModalOverlay} onClick={() => setShowAttachments(false)}>
          <div className={styles.playerModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeaderRow}>
              <h4 className={styles.modalHeaderTitle}>
                <Paperclip size={18} color="#a855f7" /> Lecture Attachments
              </h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setShowAttachments(false)}>
                <X size={16} />
              </button>
            </div>

            <div className={styles.attachmentItem}>
              <div>
                <div className={styles.attachmentName}>Lecture_Notes_Slides.pdf</div>
                <div className={styles.attachmentSize}>2.4 MB • Official Verified Material</div>
              </div>
              <a
                href="#download"
                className={styles.attachmentDownloadBtn}
                onClick={(e) => {
                  e.preventDefault();
                  triggerToast('Downloading PDF notes...');
                }}
              >
                <Download size={13} /> Get PDF
              </a>
            </div>

            <div className={styles.attachmentItem}>
              <div>
                <div className={styles.attachmentName}>Starter_Code_Repository.zip</div>
                <div className={styles.attachmentSize}>4.8 MB • GitHub Source Code</div>
              </div>
              <a
                href="#download"
                className={styles.attachmentDownloadBtn}
                onClick={(e) => {
                  e.preventDefault();
                  triggerToast('Downloading starter code...');
                }}
              >
                <Download size={13} /> Get Code
              </a>
            </div>

            <div className={styles.attachmentItem}>
              <div>
                <div className={styles.attachmentName}>Cheatsheet_Summary.pdf</div>
                <div className={styles.attachmentSize}>1.1 MB • Quick Revision Guide</div>
              </div>
              <a
                href="#download"
                className={styles.attachmentDownloadBtn}
                onClick={(e) => {
                  e.preventDefault();
                  triggerToast('Downloading cheatsheet...');
                }}
              >
                <Download size={13} /> Get PDF
              </a>
            </div>
          </div>
        </div>
      )}

      {/* RATING MODAL */}
      {showRating && (
        <div className={styles.playerModalOverlay} onClick={() => setShowRating(false)}>
          <div className={styles.playerModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeaderRow}>
              <h4 className={styles.modalHeaderTitle}>
                <Star size={18} color="#fbbf24" /> Rate this Lecture
              </h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setShowRating(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: '0 0 10px', textAlign: 'center' }}>
              How satisfied are you with the concept explanation and clarity?
            </p>
            <div className={styles.starRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`${styles.starBtn} ${s <= ratingVal ? styles.starBtnActive : ''}`}
                  onClick={() => setRatingVal(s)}
                >
                  <Star size={28} fill={s <= ratingVal ? '#fbbf24' : 'none'} />
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.modalPrimaryBtn}
              onClick={() => {
                setShowRating(false);
                triggerToast('Thank you! Rating submitted.');
              }}
            >
              Submit Rating
            </button>
          </div>
        </div>
      )}

      {/* REPORT ISSUE MODAL */}
      {showReport && (
        <div className={styles.playerModalOverlay} onClick={() => setShowReport(false)}>
          <div className={styles.playerModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeaderRow}>
              <h4 className={styles.modalHeaderTitle}>
                <AlertTriangle size={18} color="#f87171" /> Report Video Issue
              </h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setShowReport(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-light)', margin: '0 0 10px' }}>
              Report any audio distortion, missing slide, or playback glitch to faculty:
            </p>
            <textarea
              rows={3}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="Describe the issue at timestamp..."
              style={{
                width: '100%',
                background: 'rgba(var(--surface-rgb),0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                color: '#ffffff',
                padding: '8px 10px',
                fontSize: '12px',
                outline: 'none',
                marginBottom: '12px',
                resize: 'none',
              }}
            />
            <button
              type="button"
              className={styles.modalPrimaryBtn}
              onClick={() => {
                setShowReport(false);
                setReportText('');
                triggerToast('Report received. Mentors notified.');
              }}
            >
              Submit Report
            </button>
          </div>
        </div>
      )}

      {/* DOUBTS / ASK QUESTION DRAWER */}
      {showDoubts && (
        <div className={styles.playerModalOverlay} onClick={() => setShowDoubts(false)}>
          <div className={styles.playerModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeaderRow}>
              <h4 className={styles.modalHeaderTitle}>
                <MessageSquare size={18} color="#a855f7" /> Ask Doubt / Discussion
              </h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setShowDoubts(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ maxHeight: '180px', overflowY: 'auto', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ background: 'rgba(var(--surface-rgb),0.05)', padding: '8px 10px', borderRadius: '6px', fontSize: '12px' }}>
                <strong style={{ color: '#c084fc' }}>Mentor Faculty:</strong> Welcome! Post any questions regarding this lecture here.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                value={doubtInput}
                onChange={(e) => setDoubtInput(e.target.value)}
                placeholder="Type your question..."
                style={{
                  flex: 1,
                  background: 'rgba(var(--surface-rgb),0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '6px',
                  color: '#fff',
                  padding: '6px 10px',
                  fontSize: '12px',
                  outline: 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && doubtInput.trim()) {
                    triggerToast('Doubt sent to mentor queue');
                    setDoubtInput('');
                  }
                }}
              />
              <button
                type="button"
                className={styles.attachmentDownloadBtn}
                onClick={() => {
                  if (doubtInput.trim()) {
                    triggerToast('Doubt sent to mentor queue');
                    setDoubtInput('');
                  }
                }}
              >
                <Send size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK NOTES MODAL */}
      {showNotes && (
        <div className={styles.playerModalOverlay} onClick={() => setShowNotes(false)}>
          <div className={styles.playerModalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeaderRow}>
              <h4 className={styles.modalHeaderTitle}>
                <FileText size={18} color="#a855f7" /> Lecture Notes & Summary
              </h4>
              <button type="button" className={styles.modalCloseBtn} onClick={() => setShowNotes(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ fontSize: '12px', color: '#d6d3d1', lineHeight: 1.6, maxHeight: '200px', overflowY: 'auto' }}>
              <p style={{ margin: '0 0 8px' }}>
                <strong>Key Takeaway:</strong> Understand the foundational architecture, event flow, and state propagation presented in this module.
              </p>
              <ul style={{ paddingLeft: '18px', margin: 0 }}>
                <li>Modular component breakdown</li>
                <li>Performance optimizations & avoiding re-renders</li>
                <li>Production best practices & code cleanliness</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
