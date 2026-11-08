'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../../../context/AuthContext';
import { isSuperAdminEmail } from '../../../lib/auth-helpers';
import styles from './live.module.css';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  Hand,
  Send,
  Code2,
  Link2,
  Volume2,
  VolumeX,
  ChevronLeft,
} from 'lucide-react';

interface ChatMessage {
  _id?: string;
  senderEmail: string;
  senderName: string;
  senderAvatar?: string;
  senderRole: 'instructor' | 'mentor' | 'student';
  text: string;
  codeSnippet?: {
    code: string;
    language: string;
  };
  type: 'chat' | 'question' | 'announcement';
  isPinned?: boolean;
  createdAt: string;
}

interface Attendee {
  userEmail: string;
  userName: string;
  userRole?: string;
  socketId?: string;
}

function authHeaders(): Record<string, string> {
  let token = '';
  try { token = localStorage.getItem('bv_token') || ''; } catch {}
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export default function LiveClassroomPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = (params?.sessionId as string) || 'frontend-developer-weekend-live';
  const { user, isAdmin } = useAuth();

  // Classroom Session Metadata
  const [sessionData, setSessionData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Active Tab: 'chat' | 'questions' | 'attendees'
  const [activeTab, setActiveTab] = useState<'chat' | 'questions' | 'attendees'>('chat');

  // Media & WebRTC States
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  // Real-Time Chat & Attendees
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [attendeeCount, setAttendeeCount] = useState<number>(1);
  const [inputMessage, setInputMessage] = useState('');
  const [showCodeSnippetInput, setShowCodeSnippetInput] = useState(false);
  const [codeSnippetContent, setCodeSnippetContent] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('javascript');

  // Attendance Watch Duration Tracker
  const [watchedMinutes, setWatchedMinutes] = useState(0);

  // Video Refs
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // User Role Detection (Only instructor/admin can broadcast live)
  const isInstructor = Boolean(
    user && (
      isSuperAdminEmail(user.email) ||
      user.role === 'admin' ||
      user.isTeamMember ||
      (sessionData?.instructorEmail && user.email?.toLowerCase() === sessionData.instructorEmail?.toLowerCase())
    )
  );

  const currentUserRole: 'instructor' | 'mentor' | 'student' = isInstructor ? 'instructor' : 'student';
  const currentUserName = user?.name || (isInstructor ? 'Lead Faculty' : 'Student Learner');
  const currentUserEmail = user?.email || (isInstructor ? 'faculty@binaryvidya.com' : 'student@binaryvidya.com');

  // 1. Fetch Session Metadata & Initial Chat History via Next.js API
  useEffect(() => {
    async function fetchSession() {
      try {
        setLoading(true);
        const res = await fetch(`/api/live/sessions/${sessionId}`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success && data.session) {
          setSessionData(data.session);
          if (Array.isArray(data.chatHistory) && data.chatHistory.length > 0) {
            setMessages(data.chatHistory);
          }
        }
      } catch (err) {
        console.error('[Live Session Fetch Error]:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [sessionId]);

  // 2. Initialize Real-Time Socket Connection
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
    let socket: Socket | null = null;

    try {
      let authToken = '';
      try { authToken = localStorage.getItem('bv_token') || ''; } catch {}
      socket = io(socketUrl, {
        auth: { token: authToken }, // required: socket server verifies this JWT
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 4,
        timeout: 5000,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        // Join the classroom room
        socket?.emit('join_live_room', {
          sessionId,
          userEmail: currentUserEmail,
          userName: currentUserName,
          userRole: currentUserRole,
        });
      });

      socket.on('attendee_joined', (payload: { user: Attendee; attendeesCount: number; attendees: Attendee[] }) => {
        setAttendeeCount(payload.attendeesCount || 1);
        if (Array.isArray(payload.attendees)) {
          setAttendees(payload.attendees);
        }
      });

      socket.on('attendee_left', (payload: { attendeesCount: number; attendees: Attendee[] }) => {
        setAttendeeCount(payload.attendeesCount || 1);
        if (Array.isArray(payload.attendees)) {
          setAttendees(payload.attendees);
        }
      });

      socket.on('chat_history', (history: ChatMessage[]) => {
        if (Array.isArray(history) && history.length > 0) {
          setMessages(history);
        }
      });

      socket.on('new_chat_message', (msg: ChatMessage) => {
        setMessages((prev) => [...prev, msg]);
      });

      socket.on('session_status_changed', (payload: { sessionId: string; status: 'scheduled' | 'live' | 'ended' }) => {
        setSessionData((prev: any) => (prev ? { ...prev, status: payload.status } : prev));
      });

      socket.on('student_raised_hand', (payload: { userName: string }) => {
        // Show in chat as system notification
        setMessages((prev) => [
          ...prev,
          {
            senderEmail: 'system@binaryvidya.com',
            senderName: 'Classroom System',
            senderRole: 'mentor',
            text: `${payload.userName} raised their hand.`,
            type: 'announcement',
            createdAt: new Date().toISOString(),
          },
        ]);
      });
    } catch (err) {
      console.warn('[Socket Connection]: Real-time socket server offline. Operating in resilient standalone mode.');
    }

    return () => {
      socket?.disconnect();
    };
  }, [sessionId, currentUserEmail, currentUserName, currentUserRole]);

  // 3. Scroll to latest chat message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 4. Attendance Watch Time Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setWatchedMinutes((prev) => {
        const next = prev + 1;
        // Periodically log watch progress to API
        if (next % 5 === 0 && currentUserEmail) {
          fetch(`/api/live/sessions/${sessionId}`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({
              action: 'log_attendance',
              attendanceData: {
                userEmail: currentUserEmail,
                userName: currentUserName,
                watchDurationMinutes: next,
              },
            }),
          }).catch(() => {});
        }
        return next;
      });
    }, 60000); // every 1 min

    return () => clearInterval(timer);
  }, [sessionId, currentUserEmail, currentUserName]);

  // 5. Broadcast Control Actions (Instructor Only)
  const handleStartBroadcast = async () => {
    if (!isInstructor) return;
    try {
      const res = await fetch(`/api/live/sessions/${sessionId}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'start_session' }),
      });
      const data = await res.json();
      if (data.success) {
        setSessionData((prev: any) => ({ ...prev, status: 'live' }));
        socketRef.current?.emit('session_started', { sessionId });
        await toggleCamera();
      }
    } catch (err) {
      console.error('Failed to start broadcast:', err);
    }
  };

  const handleEndBroadcast = async () => {
    if (!isInstructor || !confirm('Are you sure you want to end this live broadcast for all attendees?')) return;
    try {
      await fetch(`/api/live/sessions/${sessionId}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'end_session' }),
      });
      setSessionData((prev: any) => ({ ...prev, status: 'ended' }));
      socketRef.current?.emit('session_ended', { sessionId });
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      setIsBroadcasting(false);
      setIsCameraOn(false);
      setIsScreenSharing(false);
    } catch (err) {
      console.error('Failed to end broadcast:', err);
    }
  };

  // 6. Camera & Microphone Toggle Handlers (Instructor broadcasts, Student listens)
  const toggleCamera = async () => {
    if (!isInstructor) {
      alert('Only the designated instructor can broadcast video.');
      return;
    }

    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCameraOn(videoTrack.enabled);
        return;
      }
    }

    // Acquire camera stream if not active
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: isMicOn });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setIsCameraOn(true);
      setIsBroadcasting(true);
    } catch (err) {
      console.warn('Camera access denied or device not found.');
      setIsCameraOn(!isCameraOn);
    }
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicOn(audioTrack.enabled);
        return;
      }
    }
    setIsMicOn(!isMicOn);
  };

  const toggleScreenShare = async () => {
    if (!isInstructor) {
      alert('Only the designated instructor can share screen.');
      return;
    }

    if (isScreenSharing) {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      setIsScreenSharing(false);
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      localStreamRef.current = screenStream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
      }
      setIsScreenSharing(true);
      setIsBroadcasting(true);

      screenStream.getVideoTracks()[0].onended = () => {
        setIsScreenSharing(false);
      };
    } catch (err) {
      console.warn('Screen sharing cancelled or not supported.');
    }
  };

  const toggleRaiseHand = () => {
    const nextState = !isHandRaised;
    setIsHandRaised(nextState);

    if (socketRef.current?.connected) {
      if (nextState) {
        socketRef.current.emit('raise_hand', {
          sessionId,
          userName: currentUserName,
          userEmail: currentUserEmail,
        });
      } else {
        socketRef.current.emit('lower_hand', {
          sessionId,
          userName: currentUserName,
        });
      }
    }
  };

  // 6. Send Chat Message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() && !codeSnippetContent.trim()) return;

    const payload: ChatMessage = {
      senderEmail: currentUserEmail,
      senderName: currentUserName,
      senderRole: currentUserRole,
      text: inputMessage.trim() || 'Shared a code snippet:',
      codeSnippet: codeSnippetContent.trim()
        ? { code: codeSnippetContent.trim(), language: codeLanguage }
        : undefined,
      type: activeTab === 'questions' ? 'question' : 'chat',
      createdAt: new Date().toISOString(),
    };

    // If socket is connected, emit real-time
    if (socketRef.current?.connected) {
      socketRef.current.emit('send_chat_message', {
        ...payload,
        sessionId,
      });
    } else {
      // Local optimistic update + REST fallback
      setMessages((prev) => [...prev, payload]);
      fetch(`/api/live/sessions/${sessionId}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'post_message', messageData: payload }),
      }).catch(() => {});
    }

    setInputMessage('');
    setCodeSnippetContent('');
    setShowCodeSnippetInput(false);
  };

  const copyClassLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    alert('Class link copied.');
  };

  // Attach the local camera/screen stream whenever the preview element mounts.
  const attachLocalVideo = (el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && localStreamRef.current && el.srcObject !== localStreamRef.current) {
      el.srcObject = localStreamRef.current;
    }
  };

  const onlineCount = Math.max(attendeeCount, attendees.length || 1);
  const status: 'scheduled' | 'live' | 'ended' | undefined = sessionData?.status;
  const visibleMessages = messages.filter((m) => (activeTab === 'questions' ? m.type === 'question' : true));

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <Link href="/my-learning" className={styles.backLink}>
            <ChevronLeft size={15} /> My learning
          </Link>
          <div className={styles.titleRow}>
            {status === 'live' && (
              <span className={styles.liveLabel}>
                <span className={styles.liveDot} /> Live
              </span>
            )}
            <h1 className={styles.sessionTitle}>{sessionData?.title || (loading ? 'Loading class...' : 'Live class')}</h1>
          </div>
        </div>

        <dl className={styles.stats}>
          <div>
            <dt>Online</dt>
            <dd>{onlineCount}</dd>
          </div>
          <div>
            <dt>Your attendance</dt>
            <dd>{watchedMinutes} min</dd>
          </div>
        </dl>
      </header>

      <div className={styles.workspace}>
        <section className={styles.stageCol}>
          {status === 'scheduled' ? (
            <div className={styles.notice}>
              {sessionData.thumbnail && (
                <img src={sessionData.thumbnail} alt="" className={styles.noticeThumb} />
              )}
              <p className={styles.noticeKicker}>Scheduled live class</p>
              <h2 className={styles.noticeTitle}>{sessionData.title}</h2>
              <dl className={styles.facts}>
                {sessionData.courseTitle && (
                  <div>
                    <dt>Course</dt>
                    <dd>{sessionData.courseTitle}</dd>
                  </div>
                )}
                <div>
                  <dt>Starts</dt>
                  <dd>
                    {sessionData.scheduledAt
                      ? new Date(sessionData.scheduledAt).toLocaleString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Time to be announced'}
                  </dd>
                </div>
                {sessionData.instructorName && (
                  <div>
                    <dt>Instructor</dt>
                    <dd>{sessionData.instructorName}</dd>
                  </div>
                )}
              </dl>

              {isInstructor ? (
                <button onClick={handleStartBroadcast} className={styles.primaryBtn} type="button">
                  Start live class
                </button>
              ) : (
                <p className={styles.noticeText}>
                  The class hasn&apos;t started yet. This page will switch to the live video when the instructor starts it.
                </p>
              )}
            </div>
          ) : status === 'ended' ? (
            <div className={styles.notice}>
              <h2 className={styles.noticeTitle}>This live class has ended</h2>
              <Link href="/my-learning" className={styles.primaryBtn}>
                Back to My learning
              </Link>
            </div>
          ) : (
            <div className={styles.videoFrame}>
              {isBroadcasting ? (
                <video ref={attachLocalVideo} autoPlay playsInline muted className={styles.video} />
              ) : (
                <>
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    controls
                    muted={!isInstructor && !isMicOn}
                    className={styles.video}
                  />
                  <div className={styles.videoPlaceholder}>
                    <p className={styles.placeholderTitle}>{sessionData?.title || 'Live class'}</p>
                    {(sessionData?.courseTitle || sessionData?.instructorName) && (
                      <p className={styles.placeholderMeta}>
                        {[sessionData?.courseTitle, sessionData?.instructorName].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <p className={styles.placeholderMeta}>Waiting for the instructor&apos;s video.</p>
                  </div>
                </>
              )}
            </div>
          )}

          <div className={styles.controlsBar}>
            {isInstructor ? (
              <>
                <div className={styles.controlsGroup}>
                  <button
                    onClick={toggleMic}
                    className={`${styles.iconBtn} ${!isMicOn ? styles.iconBtnOff : ''}`}
                    aria-label={isMicOn ? 'Mute microphone' : 'Unmute microphone'}
                    title={isMicOn ? 'Mute microphone' : 'Unmute microphone'}
                    type="button"
                  >
                    {isMicOn ? <Mic size={18} /> : <MicOff size={18} />}
                  </button>
                  <button
                    onClick={toggleCamera}
                    className={`${styles.iconBtn} ${!isCameraOn ? styles.iconBtnOff : ''}`}
                    aria-label={isCameraOn ? 'Turn camera off' : 'Turn camera on'}
                    title={isCameraOn ? 'Turn camera off' : 'Turn camera on'}
                    type="button"
                  >
                    {isCameraOn ? <Video size={18} /> : <VideoOff size={18} />}
                  </button>
                  <button
                    onClick={toggleScreenShare}
                    className={`${styles.iconBtn} ${isScreenSharing ? styles.iconBtnOn : ''}`}
                    aria-label={isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
                    aria-pressed={isScreenSharing}
                    title={isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
                    type="button"
                  >
                    <ScreenShare size={18} />
                  </button>
                  <button
                    onClick={copyClassLink}
                    className={styles.iconBtn}
                    aria-label="Copy class link"
                    title="Copy class link"
                    type="button"
                  >
                    <Link2 size={18} />
                  </button>
                </div>
                <button onClick={handleEndBroadcast} className={styles.dangerBtn} type="button">
                  End class for everyone
                </button>
              </>
            ) : (
              <>
                <div className={styles.controlsGroup}>
                  <button
                    onClick={toggleMic}
                    className={`${styles.iconBtn} ${!isMicOn ? styles.iconBtnOff : ''}`}
                    aria-label={isMicOn ? 'Mute class audio' : 'Unmute class audio'}
                    title={isMicOn ? 'Mute class audio' : 'Unmute class audio'}
                    type="button"
                  >
                    {isMicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
                  </button>
                  <button
                    onClick={toggleRaiseHand}
                    className={`${styles.secondaryBtn} ${isHandRaised ? styles.secondaryBtnOn : ''}`}
                    aria-pressed={isHandRaised}
                    type="button"
                  >
                    <Hand size={16} />
                    {isHandRaised ? 'Lower hand' : 'Raise hand'}
                  </button>
                  <button
                    onClick={copyClassLink}
                    className={styles.iconBtn}
                    aria-label="Copy class link"
                    title="Copy class link"
                    type="button"
                  >
                    <Link2 size={18} />
                  </button>
                </div>
                <button onClick={() => router.push('/my-learning')} className={styles.secondaryBtn} type="button">
                  Leave class
                </button>
              </>
            )}
          </div>
        </section>

        <aside className={styles.chatPanel}>
          <div className={styles.tabs} role="tablist">
            <button
              onClick={() => setActiveTab('chat')}
              className={`${styles.tab} ${activeTab === 'chat' ? styles.tabActive : ''}`}
              role="tab"
              aria-selected={activeTab === 'chat'}
              type="button"
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab('questions')}
              className={`${styles.tab} ${activeTab === 'questions' ? styles.tabActive : ''}`}
              role="tab"
              aria-selected={activeTab === 'questions'}
              type="button"
            >
              Questions
            </button>
            <button
              onClick={() => setActiveTab('attendees')}
              className={`${styles.tab} ${activeTab === 'attendees' ? styles.tabActive : ''}`}
              role="tab"
              aria-selected={activeTab === 'attendees'}
              type="button"
            >
              People ({onlineCount})
            </button>
          </div>

          {sessionData?.pinnedAnnouncement && (
            <div className={styles.pinned}>
              <span className={styles.pinnedLabel}>Pinned</span>
              <span className={styles.pinnedText}>{sessionData.pinnedAnnouncement}</span>
            </div>
          )}

          {activeTab === 'attendees' ? (
            <ul className={styles.feed}>
              <li className={`${styles.person} ${styles.personHost}`}>
                <span className={`${styles.avatar} ${styles.avatarInstructor}`}>
                  {(sessionData?.instructorName || 'I').charAt(0).toUpperCase()}
                </span>
                <span className={styles.personText}>
                  <span className={styles.personName}>{sessionData?.instructorName || 'Instructor'}</span>
                  <span className={styles.personMeta}>Instructor</span>
                </span>
              </li>
              {attendees.map((att, idx) => (
                <li key={att.socketId || idx} className={styles.person}>
                  <span className={styles.avatar}>{att.userName?.charAt(0).toUpperCase() || 'S'}</span>
                  <span className={styles.personText}>
                    <span className={styles.personName}>{att.userName}</span>
                    <span className={styles.personMeta}>{att.userEmail}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.feed}>
              {visibleMessages.length === 0 ? (
                <p className={styles.emptyFeed}>
                  {activeTab === 'questions'
                    ? 'No questions yet. Ask one below and the instructor will see it.'
                    : 'No messages yet.'}
                </p>
              ) : (
                visibleMessages.map((msg, idx) => {
                  const isInst = msg.senderRole === 'instructor';
                  const timeStr = msg.createdAt
                    ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '';

                  return (
                    <div key={msg._id || idx} className={styles.message}>
                      <span className={`${styles.avatar} ${isInst ? styles.avatarInstructor : ''}`}>
                        {msg.senderName?.charAt(0).toUpperCase() || 'U'}
                      </span>
                      <div className={styles.messageBody}>
                        <div className={styles.messageHead}>
                          <span className={styles.senderName}>{msg.senderName}</span>
                          {msg.senderRole !== 'student' && (
                            <span className={isInst ? styles.roleInstructor : styles.roleOther}>
                              {isInst ? 'Instructor' : 'Mentor'}
                            </span>
                          )}
                          <span className={styles.messageTime}>{timeStr}</span>
                        </div>
                        <p className={styles.messageText}>{msg.text}</p>
                        {msg.codeSnippet && msg.codeSnippet.code && (
                          <pre className={styles.codeBox}>
                            <code>{msg.codeSnippet.code}</code>
                          </pre>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          <div className={styles.composer}>
            {showCodeSnippetInput && (
              <textarea
                value={codeSnippetContent}
                onChange={(e) => setCodeSnippetContent(e.target.value)}
                placeholder="Paste your code here"
                rows={4}
                className={styles.codeInput}
                aria-label="Code snippet"
              />
            )}

            <form onSubmit={handleSendMessage} className={styles.inputRow}>
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={activeTab === 'questions' ? 'Ask the instructor a question' : 'Write a message'}
                className={styles.chatInput}
                aria-label={activeTab === 'questions' ? 'Question' : 'Message'}
              />
              <button
                type="button"
                onClick={() => setShowCodeSnippetInput(!showCodeSnippetInput)}
                className={`${styles.iconBtnPlain} ${showCodeSnippetInput ? styles.iconBtnPlainOn : ''}`}
                aria-label={showCodeSnippetInput ? 'Hide code box' : 'Add code'}
                aria-pressed={showCodeSnippetInput}
                title="Add code"
              >
                <Code2 size={17} />
              </button>
              <button
                type="submit"
                disabled={!inputMessage.trim() && !codeSnippetContent.trim()}
                className={styles.sendBtn}
                aria-label="Send"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
