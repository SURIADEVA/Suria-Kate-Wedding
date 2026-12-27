export const SOUNDTRACK_VIDEO_ID = 'GxldQ9eX2wo';
export const SOUNDTRACK_TITLE = 'Until I Found You — Stephen Sanchez';
export const SOUNDTRACK_YOUTUBE_URL = `https://www.youtube.com/watch?v=${SOUNDTRACK_VIDEO_ID}`;

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  mute: () => void;
  setVolume: (vol: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTEvent {
  data: number;
  target: YTPlayer;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      height: string | number;
      width: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: YTEvent) => void;
        onStateChange?: (e: YTEvent) => void;
        onError?: (e: YTEvent) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface SoundtrackController {
  startFromGesture: () => void;
  toggle: () => void;
  isPlaying: () => boolean;
}

const ICON_PLAY = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>`;
const ICON_MUSIC = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-yt-iframe-api="1"]');
    if (existing) return;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.dataset.ytIframeApi = '1';
    tag.onerror = () => resolve();
    document.head.appendChild(tag);
  });
}

export function mountSoundtrackControl(root: HTMLElement): SoundtrackController {
  let player: YTPlayer | null = null;
  let ready = false;
  let playing = false;
  let pendingPlay = false;
  let embedBlocked = false;
  let initializing = false;

  root.innerHTML = `
    <div class="soundtrack-player-host" aria-hidden="true">
      <div id="ytSoundtrackFrame"></div>
    </div>
    <button
      type="button"
      class="soundtrack-toggle-btn"
      id="soundtrackToggleBtn"
      data-testid="music-toggle-btn"
      aria-pressed="false"
      aria-label="Play ${SOUNDTRACK_TITLE}"
      title="${SOUNDTRACK_TITLE}"
    >
      <span class="soundtrack-icon" id="soundtrackIcon">${ICON_MUSIC}</span>
      <span class="soundtrack-label" id="soundtrackLabel">Play Song</span>
    </button>
    <a
      class="soundtrack-fallback-link"
      id="soundtrackFallbackLink"
      href="${SOUNDTRACK_YOUTUBE_URL}"
      target="_blank"
      rel="noopener"
      style="display:none;"
    >
      Open Song on YouTube &nearr;
    </a>
  `;

  const toggleBtn = root.querySelector<HTMLButtonElement>('#soundtrackToggleBtn');
  const iconEl = root.querySelector<HTMLElement>('#soundtrackIcon');
  const labelEl = root.querySelector<HTMLElement>('#soundtrackLabel');
  const fallbackLink = root.querySelector<HTMLAnchorElement>('#soundtrackFallbackLink');

  function syncUi(): void {
    if (!toggleBtn || !iconEl || !labelEl || !fallbackLink) return;
    if (embedBlocked) {
      toggleBtn.style.display = 'none';
      fallbackLink.style.display = 'inline-flex';
      return;
    }
    toggleBtn.classList.toggle('is-playing', playing);
    toggleBtn.setAttribute('aria-pressed', String(playing));
    toggleBtn.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${SOUNDTRACK_TITLE}`);
    iconEl.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    labelEl.textContent = playing ? 'Until I Found You' : 'Play Song';
  }

  function ensurePlayer(): void {
    if (initializing || player || embedBlocked) return;
    initializing = true;

    void loadYouTubeApi().then(() => {
      const target = document.getElementById('ytSoundtrackFrame');
      if (!target || !window.YT?.Player) {
        initializing = false;
        return;
      }

      try {
        player = new window.YT.Player(target, {
          height: '200',
          width: '200',
          videoId: SOUNDTRACK_VIDEO_ID,
          playerVars: {
            autoplay: 0,
            controls: 0,
            loop: 1,
            playlist: SOUNDTRACK_VIDEO_ID,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              ready = true;
              try {
                e.target.setVolume(70);
              } catch {
                // Ignore volume restrictions on mobile Safari.
              }
              if (pendingPlay) {
                pendingPlay = false;
                try {
                  e.target.unMute();
                  e.target.playVideo();
                } catch {
                  playing = false;
                  syncUi();
                }
              }
            },
            onStateChange: (e) => {
              const YTState = window.YT?.PlayerState;
              if (!YTState) return;
              if (e.data === YTState.PLAYING || e.data === YTState.BUFFERING) {
                playing = true;
              } else if (e.data === YTState.PAUSED) {
                playing = false;
              } else if (e.data === YTState.ENDED) {
                try {
                  e.target.playVideo();
                } catch {
                  playing = false;
                }
              }
              syncUi();
            },
            onError: (e) => {
              // 101 / 150 mean video owner disabled embedding on external sites.
              if (e.data === 101 || e.data === 150 || e.data === 100) {
                embedBlocked = true;
                playing = false;
                syncUi();
              }
            },
          },
        });
      } catch {
        initializing = false;
      }
    });
  }

  function startFromGesture(): void {
    if (embedBlocked) return;
    if (!player || !ready) {
      pendingPlay = true;
      ensurePlayer();
      return;
    }
    try {
      player.unMute();
      player.setVolume(70);
      player.playVideo();
      playing = true;
      syncUi();
    } catch {
      pendingPlay = true;
    }
  }

  function toggle(): void {
    if (embedBlocked) return;
    if (!player || !ready) {
      pendingPlay = true;
      ensurePlayer();
      return;
    }
    try {
      if (playing) {
        player.pauseVideo();
        playing = false;
      } else {
        player.unMute();
        player.setVolume(70);
        player.playVideo();
        playing = true;
      }
      syncUi();
    } catch {
      playing = false;
      syncUi();
    }
  }

  toggleBtn?.addEventListener('click', () => {
    toggle();
  });

  // Preload player silently so the first tap on "Open Invitation" starts music immediately.
  ensurePlayer();
  syncUi();

  return {
    startFromGesture,
    toggle,
    isPlaying: () => playing,
  };
}
