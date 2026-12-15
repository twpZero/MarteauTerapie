import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { classroomOf, ROOM_LIMIT, type LiveSession } from '@/modules/classroom';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useSession } from '../session/SessionProvider';
import type { VideoCall } from './video';

const PUBLIC_JITSI = 'https://meet.jit.si';

/** How to join: built-in room, Jitsi (embedded on the organisation's server) or a link. */
export function MeetingPanel({ session }: { session: LiveSession }) {
  const { t } = useI18n();
  const { tenantId } = useOrg();
  const server = useRuntimeState((r) => classroomOf(r.state, tenantId).settings.jitsiServer);
  const [shown, setShown] = useState(false);
  const meeting = session.meeting;
  if (session.cancelled || meeting.kind === 'none') return null;

  if (meeting.kind === 'link') {
    return (
      <section className="card stack" aria-labelledby="meeting-title">
        <h2 id="meeting-title">{t('meeting.title')}</h2>
        <p>
          <a href={meeting.url} target="_blank" rel="noopener noreferrer">
            {t('meeting.joinLink')}
          </a>{' '}
          <span className="hint">({new URL(meeting.url).host})</span>
        </p>
      </section>
    );
  }

  if (meeting.kind === 'jitsi') {
    const url = `${server ?? PUBLIC_JITSI}/${meeting.room}`;
    return (
      <section className="card stack" aria-labelledby="meeting-title">
        <h2 id="meeting-title">{t('meeting.title')}</h2>
        {server ? (
          shown ? (
            <iframe
              className="meeting"
              src={url}
              title={t('meeting.title')}
              allow="camera; microphone; display-capture; fullscreen; autoplay; clipboard-write"
              allowFullScreen
            />
          ) : (
            <p>
              <button type="button" onClick={() => setShown(true)}>
                {t('meeting.join')}
              </button>
            </p>
          )
        ) : (
          <>
            <p>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {t('meeting.openJitsi')}
              </a>
            </p>
            <p className="hint">{t('meeting.publicJitsi')}</p>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="card stack" aria-labelledby="meeting-title">
      <h2 id="meeting-title">{t('meeting.title')}</h2>
      <p className="hint">{t('meeting.roomHint', { limit: ROOM_LIMIT })}</p>
      <VideoRoom room={meeting.room} />
    </section>
  );
}

function VideoRoom({ room }: { room: string }) {
  const { t } = useI18n();
  const { device, user } = useSession();
  const [call, setCall] = useState<VideoCall>();
  const [local, setLocal] = useState<MediaStream>();
  const [error, setError] = useState<string>();
  const [muted, setMuted] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Leaving the page leaves the call and turns the camera off.
  const live = useRef<{ call?: VideoCall; local?: MediaStream }>({});
  useEffect(() => {
    live.current = { call, local };
  }, [call, local]);
  useEffect(
    () => () => {
      live.current.call?.leave();
      live.current.local?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  if (!device.video.available) return <p className="hint">{t('meeting.unavailable')}</p>;

  const join = async () => {
    setError(undefined);
    try {
      const stream = await navigator.mediaDevices
        .getUserMedia({ video: true, audio: true })
        .catch(() => navigator.mediaDevices.getUserMedia({ audio: true }));
      setLocal(stream);
      setCall(device.video.join(room, user?.displayName ?? '', stream));
    } catch {
      setError(t('meeting.noDevices'));
    }
  };
  const leave = () => {
    call?.leave();
    local?.getTracks().forEach((track) => track.stop());
    setCall(undefined);
    setLocal(undefined);
  };
  const toggle = (kind: 'audio' | 'video', off: boolean) =>
    local?.getTracks().forEach((track) => {
      if (track.kind === kind) track.enabled = !off;
    });

  if (!call || !local) {
    return (
      <>
        <p>
          <button type="button" onClick={() => void join()}>
            {t('meeting.join')}
          </button>
        </p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </>
    );
  }
  return (
    <Call call={call} local={local} you={t('meeting.you')}>
      <button
        type="button"
        className="secondary"
        aria-pressed={muted}
        onClick={() => {
          toggle('audio', !muted);
          setMuted(!muted);
        }}
      >
        {t('meeting.mute')}
      </button>
      <button
        type="button"
        className="secondary"
        aria-pressed={hidden}
        onClick={() => {
          toggle('video', !hidden);
          setHidden(!hidden);
        }}
      >
        {t('meeting.hideCamera')}
      </button>
      <button type="button" onClick={leave}>
        {t('meeting.leave')}
      </button>
    </Call>
  );
}

function Call({
  call,
  local,
  you,
  children,
}: {
  call: VideoCall;
  local: MediaStream;
  you: string;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const status = useSyncExternalStore(
    (l) => call.subscribe(l),
    () => call.status(),
  );
  const peers = useSyncExternalStore(
    (l) => call.subscribe(l),
    () => call.peers(),
  );
  return (
    <div className="stack">
      <p role="status">{t(`meeting.status.${status}`)}</p>
      <div className="video-grid">
        <Tile stream={local} name={you} muted />
        {peers.map((p) => (
          <Tile key={p.id} stream={p.stream} name={p.name} />
        ))}
      </div>
      <div className="inline">{children}</div>
    </div>
  );
}

function Tile({ stream, name, muted }: { stream?: MediaStream; name: string; muted?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && stream) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <figure className="video-tile">
      <video ref={ref} autoPlay playsInline muted={muted} aria-label={name} />
      <figcaption>{name}</figcaption>
    </figure>
  );
}
