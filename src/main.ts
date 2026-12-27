import './styles/main.css';
import {
  CAROUSEL_1,
  CAROUSEL_2,
  COLOURS_OF_THE_DAY,
  GALLERY_PHOTOS,
  GUIDE_ARTICLES,
  INVITATION_PDF_URL,
  MENU_DATA,
  PHOTOS,
  TIMELINE_TOP,
  VENUE_ADDRESS,
  VENUE_DOSSIERS,
  type GuideArticle,
  type TimelineItem,
} from './data/weddingData';
import { renderRsvpMount } from './components/rsvp';
import { mountDriveHub } from './components/driveHub';
import { mountSoundtrackControl, type SoundtrackController } from './components/soundtrack';
import {
  buildIcsContent,
  clamp,
  computeCountdown,
  escapeHtml,
  smoothstep,
} from './utils/weddingLogic';
import {
  CREST_MONOGRAM_SVG,
  DOUBLE_HAPPINESS_SVG,
  HAND_DRAWN_MOTIFS_HTML,
  PERANAKAN_CORNER_SVG,
  QUOTE_SVG_MARKUP,
} from './utils/svgMotifs';

type ChapterId = 'studio' | 'photographs' | 'editions' | 'interiors' | 'drive';

interface CarouselState {
  offset: number;
  targetOffset: number;
  vel: number;
  dragging: boolean;
  startX: number;
  lastX: number;
  dragDist: number;
  wrap: HTMLElement;
  track: HTMLElement;
}

const isAutostart = new URLSearchParams(location.search).get('autostart') === '1';
let currentChapter: ChapterId = 'studio';
let aboutOpen = false;
let activeMenuTab: 'standard' | 'vegetarian' = 'standard';
const carouselStates: Record<string, CarouselState> = {};
let driveHubController: { onOpen: () => void; destroy: () => void } | null = null;
let soundtrackController: SoundtrackController | null = null;

const appRoot = document.getElementById('app')!;

function renderAppShell(): void {
  appRoot.innerHTML = `
    <!-- WELCOME LETTERPRESS CURTAIN -->
    <div id="introCurtain" role="region" aria-label="Welcome Invitation">
      <div class="welcome-card-inner">
        <div id="heroWordmark">
          <div class="welcome-top-crest" aria-hidden="true">${DOUBLE_HAPPINESS_SVG}</div>
          <div class="welcome-kicker">Together With Their Families</div>
          <h1 class="welcome-names" aria-label="Suriadeva and Katy Lee">
            <span class="welcome-names-line">Suriadeva</span>
            <span class="welcome-amp">&amp;</span>
            <span class="welcome-names-line">Katy Lee</span>
          </h1>
          <div class="welcome-families">
            son of Vannimuthu &amp; Munusi &nbsp;&middot;&nbsp; daughter of Subramaniam &amp; Lee Wan Chin
          </div>
        </div>

        <div id="introBioBox">
          <p id="introBioText" data-lines="Celebration of Union|in conjunction with their Registration of Marriage"></p>

          <div class="welcome-details">
            <div class="welcome-date-block">
              <em>Sunday, 14 February 2027</em><br />
              <span>Photos from 3:30 pm &middot; Feast 5:00 pm – 7:00 pm &middot; Party after 7:00 pm</span>
            </div>

            <div class="welcome-venue-block">
              LimaPulo Terrace (First Floor)
              <span class="welcome-venue-sub">27 Jalan Tong Shin &middot; Bukit Bintang, Kuala Lumpur</span>
            </div>

            <div class="welcome-disclaimer">
              Valentine&rsquo;s Day Edition &middot; Heritage Dining, Games &amp; Laughter
            </div>

            <div class="welcome-motifs" aria-hidden="true">${HAND_DRAWN_MOTIFS_HTML}</div>

            <button type="button" class="welcome-enter-btn" id="enterInviteBtn">Open Invitation</button>
          </div>
        </div>
      </div>

      <div id="introHint">Tap &ldquo;Open Invitation&rdquo; to enter with music &darr;</div>
    </div>

    <!-- FIXED 3-ZONE TOP BAR -->
    <header id="siteHeader">
      <button type="button" class="header-brand" data-nav-chapter="studio">
        Suriadeva <em>&amp;</em> Katy
      </button>

      <nav class="header-nav" aria-label="Invitation Chapters">
        <button type="button" class="header-nav-link active" data-nav-chapter="studio">Invitation</button>
        <button type="button" class="header-nav-link" data-nav-chapter="photographs">Photos</button>
        <button type="button" class="header-nav-link" data-nav-chapter="editions">Schedule</button>
        <button type="button" class="header-nav-link" data-nav-chapter="interiors">Venue &amp; Attire</button>
        <button type="button" class="header-nav-link" data-nav-chapter="drive">Drive</button>
        <button type="button" class="header-nav-link" id="aboutToggleBtn">Story</button>
      </nav>

      <button type="button" class="header-cta" id="headerRsvpBtn">RSVP</button>
    </header>

    <!-- OUR STORY FROSTED OVERLAY -->
    <div id="aboutOverlay" role="dialog" aria-modal="true" aria-label="Our Story and Venue Reality Check">
      <div class="about-center-note">
        <span class="about-kicker">Kuala Lumpur &middot; 14 February 2027</span>
        <p>Yes, we picked Valentine&rsquo;s Day to register our marriage — consider your dinner plans officially upgraded from overpriced roses to free-flow iced lemon tea and Curry Lamb.</p>
        <p>LimaPulo Terrace sits inside a lovingly aged vintage shophouse full of warm timber beams, Peranakan soul, and extraordinary home-style food.</p>
      </div>
      <div class="about-right-col">
        <div>
          <strong>LimaPulo Terrace</strong><br />
          27 Jalan Tong Shin, Bukit Bintang<br />
          50200 Kuala Lumpur
        </div>
        <div>
          <button type="button" class="about-action-link" data-about-action="rsvp">Confirm RSVP before Jan 7</button>
          <button type="button" class="about-action-link" data-about-action="schedule">3:30 pm – Late Schedule</button>
          <button type="button" class="about-action-link" data-about-action="venue">Venue &amp; Colours</button>
          <a href="${INVITATION_PDF_URL}" target="_blank" rel="noopener">View Digital Invitation (PDF)</a>
        </div>
        <button type="button" class="about-close-btn" id="aboutCloseBtn">Close &times;</button>
      </div>
    </div>

    <!-- MAIN CHAPTER STAGE -->
    <main id="chapterStage">
      <!-- ==================== CHAPTER I: INVITATION MONOGRAPH ==================== -->
      <section id="view-studio" class="chapter-view active" aria-label="Wedding Invitation">
        <div class="studio-top-spacer"></div>

        <!-- HERO SPLIT -->
        <div class="ed-grid">
          <div class="hero-spread">
            <div class="hero-text-pane">
              <span class="hero-eyebrow">囍 &nbsp;&middot;&nbsp; Celebration of Union &middot; Registration of Marriage</span>
              <h2 class="hero-headline">Suriadeva &amp; Katy Lee invite you <em>to feast</em>.</h2>
              <p class="hero-subcopy">
                On Sunday, 14 February 2027, we are taking over a vintage heritage shophouse in Bukit Bintang for crispy Bakwan Jagung, serious curry, questionable party games, and loud laughter.
              </p>
              <div class="hero-meta-line">
                <span>14 Feb 2027</span>
                <span aria-hidden="true">&middot;</span>
                <span>LimaPulo Terrace, KL</span>
                <span aria-hidden="true">&middot;</span>
                <span>3:30 pm – Late</span>
                <span aria-hidden="true">&middot;</span>
                <span>Free-Flow Iced Lemon Tea</span>
              </div>
              <div class="hero-actions">
                <button type="button" class="btn-primary-rustic" id="heroRsvpBtn">Seal Your RSVP</button>
                <a class="btn-secondary-link" href="#menuSection">Jump to the Feast Menu</a>
                <a class="btn-secondary-link" href="${INVITATION_PDF_URL}" target="_blank" rel="noopener">Digital Invitation (PDF)</a>
              </div>
            </div>

            <div class="hero-photo-pane">
              <div class="hero-photo-frame">
                <img class="is-hero-run" src="${PHOTOS.run_red}" alt="Katy running joyfully toward a laughing Suriadeva against a giant weathered red plaster wall" data-lightbox-cap="Sunday mood — Katy running toward Suriadeva against our favourite weathered red wall." />
              </div>
              <span class="caption-micro">Sunday mood against our favourite weathered red plaster wall.</span>
            </div>
          </div>

          <!-- 4-COLUMN QUICK FACTS STRIP -->
          <div class="facts-strip">
            <div class="fact-cell">
              <span class="fact-label">Date &amp; Day</span>
              <span class="fact-value">Sun, 14 Feb 2027</span>
              <span class="fact-sub">Yes, Valentine&rsquo;s Day. You&rsquo;re welcome.</span>
            </div>
            <div class="fact-cell">
              <span class="fact-label">Venue</span>
              <span class="fact-value">LimaPulo Terrace</span>
              <span class="fact-sub">27 Jalan Tong Shin, Bukit Bintang</span>
            </div>
            <div class="fact-cell">
              <span class="fact-label">Flow of the Day</span>
              <span class="fact-value">3:30 pm &rarr; Late</span>
              <span class="fact-sub">Photos 3:30 &middot; Dinner 5:00 &middot; Party 7:00+</span>
            </div>
            <div class="fact-cell">
              <span class="fact-label">Countdown</span>
              <span class="fact-value" id="heroCountdownInline">--- days</span>
              <span class="fact-sub">Until the Bakwan Jagung lands</span>
            </div>
          </div>
        </div>

        <!-- LEAD NOTE + LIVE COUNTDOWN + STORY CHRONOLOGY -->
        <div class="ed-grid row-gap-lg">
          <div class="col-wide-6 body-stack">
            <p class="lead-para">
              Together with their families — Vannimuthu &amp; Munusi, and Subramaniam &amp; Lee Wan Chin — Suriadeva and Katy Lee warmly request the pleasure of your company at LimaPulo Terrace, 27 Jalan Tong Shin.
            </p>
            <p class="body-para">
              Before you iron your finest kebaya or dust off your sharpest suit, expect warm timber, Peranakan soul, old-school Kuala Lumpur hospitality, and a feast worth every single bite.
            </p>

            <div class="story-chronology" aria-label="Couple Notes">
              <div class="chron-row open">
                <button type="button" class="chron-btn" aria-expanded="true"><span><em>The Dress &amp; Shoe Tip</em> &middot; Colours of the Day</span><span>&minus;</span></button>
                <div class="chron-detail">Pull inspiration from our floral card&rsquo;s five Peranakan hues: Sky Porcelain, Bougainvillea Rose, Heritage Coral, Marigold Spice, and Pandan Leaf. Comfortable shoes are always a smart call in an old shophouse.</div>
              </div>
              <div class="chron-row">
                <button type="button" class="chron-btn" aria-expanded="false"><span><em>The Evening Flow</em> &middot; 3:30 pm to Late</span><span>+</span></button>
                <div class="chron-detail">Doors open at <strong>3:30 pm</strong> for photoshoot sessions, dinner rolls out <strong>5:00 pm – 7:00 pm</strong>, and couple videos, games, music &amp; dance kick off <strong>after 7:00 pm</strong>.</div>
              </div>
              <div class="chron-row">
                <button type="button" class="chron-btn" aria-expanded="false"><span><em>The Valentine&rsquo;s Takeover</em> &middot; 14 Feb 2027</span><span>+</span></button>
                <div class="chron-detail">We saved you from awkwardly booking a tiny two-top at an overpriced restaurant. Here you get Mini Nyonya Laksa, Curry Lamb, Sago, and your favourite couple officially tying the knot.</div>
              </div>
            </div>
          </div>

          <div class="col-margin-right">
            <div class="countdown-margin" aria-label="Countdown to 14 February 2027">
              <div><span class="cd-cell-val" id="cdDays">---</span><span class="cd-cell-lbl">Days</span></div>
              <div><span class="cd-cell-val" id="cdHours">--</span><span class="cd-cell-lbl">Hrs</span></div>
              <div><span class="cd-cell-val" id="cdMin">--</span><span class="cd-cell-lbl">Min</span></div>
            </div>
            <p class="margin-note">
              <em>Save the Date:</em> Add our day to your phone via <button type="button" class="inline-link" data-action="download-ics">calendar (.ics)</button>, or browse the <button type="button" class="inline-link" data-nav-chapter="interiors">Dress Code &amp; 5 Colours</button>.
            </p>
          </div>
        </div>

        <!-- HONEST DISCLAIMER & DANCE FLOOR POLICY BAND -->
        <div class="ed-grid row-gap-lg">
          <div class="notice-band">
            <div class="notice-corner nc-tl">${PERANAKAN_CORNER_SVG}</div>
            <div class="notice-corner nc-tr">${PERANAKAN_CORNER_SVG}</div>
            <div class="notice-corner nc-bl">${PERANAKAN_CORNER_SVG}</div>
            <div class="notice-corner nc-br">${PERANAKAN_CORNER_SVG}</div>

            <div class="notice-grid">
              <div>
                <span class="section-kicker">Honesty Clause No. 1 &middot; The Building</span>
                <h3 class="notice-heading">Old building. Vintage charm. <em>Zero lifts.</em></h3>
                <p class="notice-body">
                  LimaPulo Terrace may not be your ideal shiny glasshouse or grand five-star wedding hall — please don&rsquo;t act surprised when you arrive! It&rsquo;s a heritage Kuala Lumpur restaurant tucked on the <strong>first floor</strong> with a classic staircase and all the warmth, character, and nostalgia a ballroom could never buy.
                </p>
              </div>

              <div>
                <span class="section-kicker">Honesty Clause No. 2 &middot; After 7:00 PM Dance Floor</span>
                <h3 class="notice-heading">Official <em>Dance Policy</em></h3>
                <div class="dance-split">
                  <div>
                    <div class="dance-card-role">The Groom &middot; Suriadeva</div>
                    <div class="dance-card-title">Spectator-in-Chief</div>
                    <p class="dance-card-text">Please leave the groom aside for the dancing session. He deeply enjoys watching the creativity, rhythm, and skills of people from a safe, seated distance.</p>
                  </div>
                  <div>
                    <div class="dance-card-role">The Bride &middot; Katy Lee</div>
                    <div class="dance-card-title">Open Dance Card</div>
                    <p class="dance-card-text">The bride is available for a dance anytime. Seriously — grab her hand, spin her round, and bring your boldest moves once the music starts.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- PRE-WEDDING COLLAGE (ALL 7 USER PHOTOS) -->
        <div class="ed-grid row-gap-xl">
          <div class="col-collage">
            <div class="collage-header">
              <div>
                <span class="section-kicker">Pre-Wedding Roll &middot; 7 Frames</span>
                <h3 class="section-title-display">Laughter, Heritage Walls &amp; Golden Hour</h3>
              </div>
              <button type="button" class="arrow-cta" data-nav-chapter="photographs">Open Full Gallery &rarr;</button>
            </div>

            <div class="collage-board">
              <div class="collage-col-1">
                <div class="collage-photo collage-ratio-3-4">
                  <img class="is-portrait-safe" src="${PHOTOS.lift_red}" alt="Suriadeva lifting Katy high against a weathered terracotta-red wall" data-lightbox-cap="Sky-high laughter — Suriadeva doing his finest heavy lifting." />
                </div>
                <div class="collage-note">&ldquo;Pure Valentine&rsquo;s joy against our favourite terracotta wall.&rdquo;</div>
              </div>

              <div class="collage-col-2">
                <div class="collage-photo collage-ratio-3-4">
                  <img class="is-portrait-safe" src="${PHOTOS.bird_flex}" alt="Katy flexing her bicep at Suriadeva beneath a paradise flycatcher mural" data-lightbox-cap="Katy reminding Suriadeva who carries the camera bag." />
                </div>
                <div class="collage-photo collage-ratio-1-1">
                  <img class="is-portrait-safe" src="${PHOTOS.bw_close}" alt="Black-and-white close-up portrait of Katy’s ringed hand resting on Suriadeva’s shoulder" data-lightbox-cap="A rare quiet second between two very loud laughs." />
                </div>
              </div>

              <div class="collage-col-3">
                <div class="collage-photo collage-ratio-4-3">
                  <img class="is-portrait-safe" src="${PHOTOS.golden_nose}" alt="Golden-hour backlit close-up of Katy and Suriadeva smiling nose to nose" data-lightbox-cap="Amber dusk light &middot; Nose-to-nose promise." />
                </div>
                <div class="collage-bottom-pair">
                  <div class="collage-photo collage-ratio-4-5">
                    <img class="is-courtyard-safe" src="${PHOTOS.courtyard_bench}" alt="Heritage limewashed courtyard with blue door, wrought-iron bench and bougainvillea" data-lightbox-cap="Old plaster &amp; cascading bougainvillea — timeless heritage charm." />
                  </div>
                  <div class="collage-photo collage-ratio-4-5">
                    <img class="is-portrait-safe" src="${PHOTOS.jetty_twirl}" alt="Katy twirling joyfully holding Suriadeva’s hand on a sunlit jetty" data-lightbox-cap="Documented proof of our exact dance floor dynamic." />
                  </div>
                </div>
              </div>

              <div class="collage-col-4">
                <div class="collage-photo collage-ratio-3-4">
                  <img class="is-bottom-safe" src="${PHOTOS.run_red}" alt="Katy running joyfully toward a laughing Suriadeva against a coral-red wall" data-lightbox-cap="POV: Someone announced the Bakwan Jagung is ready." />
                </div>
                <div class="collage-note">Click any photograph to view full frame.</div>
              </div>
            </div>
          </div>
        </div>

        <!-- ORDER OF THE DAY SPOTLIGHT SPREAD -->
        <div class="ed-grid row-gap-xl">
          <div class="spotlight-left-col">
            <div>
              <span class="section-kicker">Programme &middot; Sunday, 14 February 2027</span>
              <blockquote class="spotlight-quote">&ldquo;Arrive for the portraits, stay for the Curry Lamb, dance with the bride.&rdquo;</blockquote>
            </div>

            <div class="spotlight-ledger" aria-label="Order of the Day">
              <div class="spotlight-ledger-row">
                <span class="spotlight-ledger-time">3:30 – 5:00</span>
                <span><strong>Photoshoot Sessions.</strong> Doors open early with Kuih Nyonya flowing start to end. Catch good light before dinner steals our focus.</span>
              </div>
              <div class="spotlight-ledger-row">
                <span class="spotlight-ledger-time">5:00 – 7:00</span>
                <span><strong>Celebration &amp; Dinner.</strong> Bakwan Jagung, Pai Tee, Mini Nyonya Laksa, Ayam Kuah Berempah, Curry Lamb, Pongteh, Kuih Nyonya &amp; Sago.</span>
              </div>
              <div class="spotlight-ledger-row">
                <span class="spotlight-ledger-time">After 7:00</span>
                <span><strong>Videos, Games, Music &amp; Dance!</strong> No alcohol planned for now — probably kombucha during the games for extra probiotics as we are ageing! Leave Suriadeva safely observing; Katy takes all dance partners.</span>
              </div>
            </div>
          </div>

          <div class="spotlight-center-col">
            <div class="figure-frame">
              <img class="ratio-3-4 is-portrait-safe" src="${PHOTOS.bird_flex}" alt="Katy flexing arm at Suriadeva beneath vintage bird mural" data-lightbox-cap="3:30 pm – 5:00 pm Photoshoot &middot; Warm-up pose inspo." />
              <span class="caption-micro">Photoshoot inspo: bold poses strictly encouraged from 3:30 pm.</span>
            </div>
          </div>

          <div class="spotlight-right-col">
            <div class="figure-frame">
              <img class="ratio-3-4 is-portrait-safe" src="${PHOTOS.jetty_twirl}" alt="Katy twirling beside Suriadeva on a sunlit waterfront jetty" data-lightbox-cap="After 7:00 pm: Katy leads the dance floor; Suriadeva claps responsibly." />
              <span class="caption-micro">After 7:00 pm: Exhibit A — Katy dances, Suriadeva admires.</span>
            </div>
            <p class="margin-note">
              <em>Evening Note:</em> Doors open from <strong>3:30 pm</strong> for relaxed photos before the feast begins at 5:00 pm — everything unfolds under one roof all evening!
            </p>
          </div>
        </div>

        <!-- THE BILL OF FARE (INTERACTIVE CLASSIC VS VEGETARIAN MENU) -->
        <div class="ed-grid row-gap-xl" id="menuSection">
          <div class="menu-section-wrap">
            <div class="menu-paper">
              <div class="menu-head">
                <span class="section-kicker">The Bill of Fare &middot; LimaPulo Terrace</span>
                <h3 class="section-title-display">Evening Heritage Feast</h3>
                <p class="margin-note" id="menuSubtitle">${MENU_DATA.standard.subtitle}</p>
                <div class="menu-tabs" role="tablist" aria-label="Choose menu view">
                  <button type="button" class="menu-tab-btn active" role="tab" aria-selected="true" data-menu-tab="standard">Classic Feast</button>
                  <button type="button" class="menu-tab-btn" role="tab" aria-selected="false" data-menu-tab="vegetarian">Vegetarian</button>
                </div>
              </div>
              <div id="menuDynamicMount"></div>
            </div>
          </div>
        </div>

        <!-- HORIZONTAL CAROUSEL #1 -->
        <div class="h-carousel-wrap" data-carousel="c1" aria-label="Pre-wedding photo strip">
          <div class="h-carousel-track" id="track-c1"></div>
          <div class="carousel-hint-arrows">
            <button type="button" class="car-arrow-btn" data-nudge="c1:360" aria-label="Previous photos">&#8249;</button>
            <button type="button" class="car-arrow-btn" data-nudge="c1:-360" aria-label="Next photos">&#8250;</button>
          </div>
        </div>

        <!-- QUOTE -->
        <div class="ed-grid">
          <div class="quote-svg-section">
            <div class="quote-svg-box">${QUOTE_SVG_MARKUP}</div>
          </div>
        </div>

        <!-- HORIZONTAL CAROUSEL #2 -->
        <div class="h-carousel-wrap" data-carousel="c2" aria-label="Couple moments strip">
          <div class="h-carousel-track" id="track-c2"></div>
          <div class="carousel-hint-arrows">
            <button type="button" class="car-arrow-btn" data-nudge="c2:360" aria-label="Previous moments">&#8249;</button>
            <button type="button" class="car-arrow-btn" data-nudge="c2:-360" aria-label="Next moments">&#8250;</button>
          </div>
        </div>

        <!-- INLINE RSVP SECTION -->
        <div class="ed-grid row-gap-md" id="rsvpSection">
          <div class="col-wide-6">
            <div class="rsvp-folio-card" id="inlineRsvpMount" aria-label="RSVP Response Card"></div>
          </div>
        </div>

        <!-- CLOSING RUSTIC FOOTER -->
        <footer class="wedding-closing-footer" aria-label="Wedding Details Footer">
          <div class="wedding-footer-inner">
            <span class="wedding-footer-eyebrow">囍 &nbsp;&middot;&nbsp; See You on Valentine&rsquo;s Day &middot; 14 Feb 2027</span>
            <h2 class="wedding-footer-headline">
              Bring an empty stomach, room for second helpings, and your best moves for Katy.
            </h2>
            <p class="wedding-footer-note">
              An old KL shophouse filled with spicy heritage food, funny videos, and everyone who makes our lives louder and better. With love &amp; laughter, <em>Suriadeva &amp; Katy Lee</em>.
            </p>

            <div class="wedding-footer-details">
              <div class="wedding-footer-col">
                <span class="wedding-footer-col-label">When &amp; Where</span>
                <p><strong>LimaPulo Terrace</strong><br />27 Jalan Tong Shin, Bukit Bintang<br />50200 Kuala Lumpur</p>
                <p><em>3:30–5:00 pm</em> &middot; Photoshoot</p>
                <p><em>5:00–7:00 pm</em> &middot; Dinner &amp; Feast</p>
                <p><em>After 7:00 pm</em> &middot; Videos, Games &amp; Dance</p>
              </div>
              <div class="wedding-footer-col">
                <span class="wedding-footer-col-label">House Rules</span>
                <p><em>Menu:</em> Classic &amp; Vegetarian &middot; Kuih Nyonya all night</p>
                <p><em>Drinks:</em> No alcohol &middot; Kombucha for the games</p>
                <p><em>Groom:</em> Safely off dance duty</p>
                <p><em>Bride:</em> Available for a dance anytime</p>
                <p><em>Dress:</em> Nyonya kebaya / dress &middot; Formal</p>
              </div>
              <div class="wedding-footer-col">
                <span class="wedding-footer-col-label">Explore &amp; Save</span>
                <button type="button" class="wedding-footer-link" data-nav-chapter="photographs">Pre-Wedding Gallery &nearr;</button>
                <button type="button" class="wedding-footer-link" data-nav-chapter="editions">Schedule &amp; Survival Guide &nearr;</button>
                <button type="button" class="wedding-footer-link" data-nav-chapter="interiors">Venue &amp; 5 Colours &nearr;</button>
                <a class="wedding-footer-link" href="${INVITATION_PDF_URL}" target="_blank" rel="noopener">Download Digital Invitation PDF &nearr;</a>
                <button type="button" class="wedding-footer-link" data-nav-chapter="drive">Wedding Google Drive Hub &nearr;</button>
                <button type="button" class="wedding-footer-link" data-action="download-ics">Add to Calendar (.ics) &nearr;</button>
              </div>
            </div>

            <div class="wedding-footer-bottom">
              <span>Suriadeva &amp; Katy Lee &middot; 14 &middot; II &middot; 2027 &middot; Powered by Bakwan Jagung &amp; Free-Flow Iced Lemon Tea</span>
              <button type="button" class="wedding-footer-top-btn" id="backToTopBtn">Back to Top &uarr;</button>
            </div>
          </div>
        </footer>
      </section>

      <!-- ==================== CHAPTER II: PRE-WEDDING GALLERY ==================== -->
      <section id="view-photographs" class="chapter-view" aria-label="Pre-Wedding Photo Gallery">
        <div class="mosaic-header-bar">
          <div>
            <span class="section-kicker">Chapter II &middot; 7 Frames</span>
            <h2 class="section-title-display">Pre-Wedding Film Roll</h2>
          </div>
          <div class="mosaic-filter-bar" role="tablist" aria-label="Filter photos">
            <button type="button" class="mosaic-filter-btn active" role="tab" aria-selected="true" data-filter-tag="all">All Frames (7)</button>
            <button type="button" class="mosaic-filter-btn" role="tab" aria-selected="false" data-filter-tag="heritage">Heritage Walls</button>
            <button type="button" class="mosaic-filter-btn" role="tab" aria-selected="false" data-filter-tag="golden">Golden Hour</button>
            <button type="button" class="mosaic-filter-btn" role="tab" aria-selected="false" data-filter-tag="courtyard">Courtyard &amp; B&amp;W</button>
          </div>
        </div>
        <div class="photo-mosaic" id="photoMosaic"></div>
        <div class="footer-monogram-zone">
          <button type="button" class="footer-monogram-box" data-action="scroll-top" aria-label="Scroll back to top">${CREST_MONOGRAM_SVG}</button>
        </div>
      </section>

      <!-- ==================== CHAPTER III: SCHEDULE & SURVIVAL GUIDE ==================== -->
      <section id="view-editions" class="chapter-view" aria-label="Evening Schedule and Guest Guide">
        <div class="editions-top-strip">
          <span class="section-kicker">Chapter III &middot; Sunday, 14 February 2027</span>
          <h2 class="section-title-display">Run of Show &amp; Guest Survival Guide</h2>
          <div class="editions-grid" id="editionsGrid"></div>
        </div>

        <div class="weekend-ics-strip">
          <span>Click any guide note below to read the full story, parking tips &amp; dance disclaimers.</span>
          <div style="display:flex;gap:18px;flex-wrap:wrap;">
            <button type="button" class="arrow-cta" data-action="download-ics">Download .ICS Calendar &nearr;</button>
            <button type="button" class="arrow-cta" data-action="open-rsvp">Open RSVP Pass &nearr;</button>
          </div>
        </div>

        <div class="archive-index" id="archiveIndex"></div>
        <div class="footer-monogram-zone">
          <button type="button" class="footer-monogram-box" data-action="scroll-top" aria-label="Scroll back to top">${CREST_MONOGRAM_SVG}</button>
        </div>
      </section>

      <!-- ==================== CHAPTER IV: VENUE & ATTIRE ==================== -->
      <section id="view-interiors" class="chapter-view" aria-label="Venue, Dress Code and Colours">
        <div class="interiors-header">
          <span class="section-kicker">Chapter IV &middot; LimaPulo Terrace &middot; Colours of the Day</span>
          <h2 class="section-title-display">The Vintage Shophouse &amp; What to Wear</h2>
        </div>
        <div class="interiors-split" id="interiorsDossiers"></div>
        <div class="footer-monogram-zone">
          <button type="button" class="footer-monogram-box" data-action="scroll-top" aria-label="Scroll back to top">${CREST_MONOGRAM_SVG}</button>
        </div>
      </section>
      <!-- ==================== CHAPTER V: GOOGLE DRIVE HUB ==================== -->
      <section id="view-drive" class="chapter-view" aria-label="Wedding Google Drive Hub">
        <div class="interiors-header">
          <span class="section-kicker">Chapter V &middot; Google Drive &amp; Backups</span>
          <h2 class="section-title-display">Wedding Drive Hub</h2>
        </div>
        <div class="drive-section-wrap" id="driveHubMount"></div>
        <div class="footer-monogram-zone">
          <button type="button" class="footer-monogram-box" data-action="scroll-top" aria-label="Scroll back to top">${CREST_MONOGRAM_SVG}</button>
        </div>
      </section>
    </main>

    <!-- COMPACT CHAPTER FOOTER (CHAPTERS II–V) -->
    <footer class="site-footer" id="siteFooter">
      <div>
        <button type="button" class="footer-ch-link active" data-nav-chapter="studio">Invitation</button>
        <span aria-hidden="true"> &middot; </span>
        <button type="button" class="footer-ch-link" data-nav-chapter="photographs">Photos</button>
        <span aria-hidden="true"> &middot; </span>
        <button type="button" class="footer-ch-link" data-nav-chapter="editions">Schedule</button>
        <span aria-hidden="true"> &middot; </span>
        <button type="button" class="footer-ch-link" data-nav-chapter="interiors">Venue &amp; Attire</button>
        <span aria-hidden="true"> &middot; </span>
        <button type="button" class="footer-ch-link" data-nav-chapter="drive">Drive</button>
      </div>
      <div>Suriadeva &amp; Katy Lee &middot; LimaPulo Terrace, KL &middot; 14 Feb 2027</div>
    </footer>

    <!-- LIGHTBOX MODAL -->
    <div id="lightboxModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Photo preview">
      <button type="button" class="modal-close-corner" data-action="close-modals">Close &times;</button>
      <div class="lightbox-inner">
        <img id="lightboxImg" src="${PHOTOS.lift_red}" alt="Expanded preview" />
        <p id="lightboxCap" class="lightbox-caption"></p>
      </div>
    </div>

    <!-- READER / RSVP MODAL -->
    <div id="articleModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Details dialog">
      <button type="button" class="modal-close-corner" data-action="close-modals">Close &times;</button>
      <div class="article-sheet" id="articleSheetBody"></div>
    </div>

    <!-- FLOATING SOUNDTRACK CONTROL -->
    <div id="soundtrackRoot" class="soundtrack-root"></div>
  `;
}

function renderMenu(tab: 'standard' | 'vegetarian'): void {
  activeMenuTab = tab;
  const data = MENU_DATA[tab];
  const sub = document.getElementById('menuSubtitle');
  if (sub) sub.textContent = data.subtitle;

  document.querySelectorAll<HTMLButtonElement>('[data-menu-tab]').forEach((btn) => {
    const isAct = btn.dataset.menuTab === tab;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });

  const mount = document.getElementById('menuDynamicMount');
  if (!mount) return;

  const renderDish = (d: { name: string; note: string; spicy?: boolean }) => `
    <div class="menu-dish">
      <div class="menu-dish-name">${escapeHtml(d.name)}${d.spicy ? ' <span class="menu-dish-spice">(shiok &amp; spicy)</span>' : ''}</div>
      <div class="menu-dish-note">${escapeHtml(d.note)}</div>
    </div>
  `;

  mount.innerHTML = `
    <div class="menu-grid-body">
      <div>
        <div class="menu-course-title">Appetiser</div>
        ${data.appetiser.map(renderDish).join('')}
        <div class="menu-course-title" style="margin-top:22px;">Starter</div>
        ${data.starter.map(renderDish).join('')}
      </div>
      <div>
        <div class="menu-course-title">Main &middot; Served with Rice</div>
        ${data.mains.map(renderDish).join('')}
      </div>
      <div>
        <div class="menu-course-title">Dessert</div>
        ${data.dessert.map(renderDish).join('')}
        <div class="menu-course-title" style="margin-top:22px;">Drinks</div>
        ${data.drinks.map(renderDish).join('')}
      </div>
    </div>
    <p class="menu-rice-footnote">* ${escapeHtml(data.riceNote)} *</p>
  `;
}

function buildIntroChars(): void {
  const el = document.getElementById('introBioText');
  if (!el) return;
  const lines = (el.dataset.lines || '').split('|');
  el.innerHTML = '';
  let idx = 0;
  lines.forEach((line) => {
    const wrap = document.createElement('span');
    wrap.style.display = 'block';
    Array.from(line).forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'char-reveal';
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.style.transitionDelay = `${240 + idx * 10}ms`;
      wrap.appendChild(s);
      idx++;
    });
    el.appendChild(wrap);
  });
}

function tickCountdown(): void {
  const parts = computeCountdown(Date.now());
  const dEl = document.getElementById('cdDays');
  const hEl = document.getElementById('cdHours');
  const mEl = document.getElementById('cdMin');
  const heroEl = document.getElementById('heroCountdownInline');
  if (dEl) dEl.textContent = String(parts.days);
  if (hEl) hEl.textContent = String(parts.hours).padStart(2, '0');
  if (mEl) mEl.textContent = String(parts.minutes).padStart(2, '0');
  if (heroEl) heroEl.textContent = parts.isPast ? 'Today!' : `${parts.days} days`;
}

function updateScrollChrome(): void {
  const curtain = document.getElementById('introCurtain');
  const heroWordmark = document.getElementById('heroWordmark');
  const bioBox = document.getElementById('introBioBox');
  if (!curtain || !heroWordmark || !bioBox) return;

  if (isAutostart || currentChapter !== 'studio') {
    document.body.classList.add('header-visible');
    return;
  }

  const y = window.scrollY;
  const p = clamp(y / 210, 0, 1);
  const wordOp = 1 - clamp(y / 140, 0, 1);
  const curtainOp = 1 - smoothstep(70, 200, y);

  curtain.style.opacity = curtainOp.toFixed(3);
  curtain.style.pointerEvents = p > 0.5 ? 'none' : 'auto';
  curtain.style.visibility = curtainOp <= 0.01 ? 'hidden' : 'visible';

  document.body.classList.toggle('header-visible', y > 120);

  if (y > 2) {
    heroWordmark.classList.add('scrubbing');
    heroWordmark.style.opacity = wordOp.toFixed(3);
    heroWordmark.style.transform = `translate3d(0, ${(p * 24).toFixed(1)}px, 0)`;
    bioBox.style.opacity = wordOp.toFixed(3);
    bioBox.style.transform = `translate3d(0, ${(p * 24).toFixed(1)}px, 0)`;
  } else {
    heroWordmark.classList.remove('scrubbing');
    heroWordmark.style.opacity = '';
    heroWordmark.style.transform = '';
    bioBox.style.opacity = '';
    bioBox.style.transform = '';
  }
}

function initCarousel(id: string, slides: readonly { key: keyof typeof PHOTOS; w: number; caption: string; meta: string }[]): void {
  const track = document.getElementById(`track-${id}`);
  if (!track || !track.parentElement) return;
  const wrap = track.parentElement;
  const allSlides = [...slides, ...slides];
  track.innerHTML = '';

  allSlides.forEach((item) => {
    const div = document.createElement('div');
    div.className = 'h-carousel-slide';
    div.style.width = `${item.w}px`;
    const img = document.createElement('img');
    img.src = PHOTOS[item.key];
    img.alt = item.caption;
    if (item.key !== 'courtyard_bench') img.className = 'is-portrait-safe';
    div.appendChild(img);
    div.addEventListener('click', () => {
      if (carouselStates[id].dragDist < 6) {
        openLightbox(img.src, `${item.caption} — ${item.meta}`);
      }
    });
    track.appendChild(div);
  });

  const st: CarouselState = (carouselStates[id] = {
    offset: -220,
    targetOffset: -220,
    vel: 0,
    dragging: false,
    startX: 0,
    lastX: 0,
    dragDist: 0,
    wrap,
    track,
  });

  wrap.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.car-arrow-btn')) return;
    st.dragging = true;
    st.dragDist = 0;
    st.startX = e.clientX;
    st.lastX = e.clientX;
    wrap.classList.add('dragging');
    wrap.setPointerCapture(e.pointerId);
  });

  wrap.addEventListener('pointermove', (e) => {
    if (!st.dragging) return;
    const dx = e.clientX - st.lastX;
    st.lastX = e.clientX;
    st.dragDist += Math.abs(dx);
    st.targetOffset += dx;
    st.vel = dx;
  });

  wrap.addEventListener('pointerup', () => {
    if (!st.dragging) return;
    st.dragging = false;
    wrap.classList.remove('dragging');
    st.targetOffset += st.vel * 6;
  });
}

function populateGallery(): void {
  const mosaic = document.getElementById('photoMosaic');
  if (!mosaic) return;
  mosaic.innerHTML = '';
  GALLERY_PHOTOS.forEach((p) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mosaic-item';
    card.dataset.tag = p.tag;
    card.style.textAlign = 'left';
    card.innerHTML = `
      <img class="${p.portraitSafe ? 'is-portrait-safe' : ''}" src="${p.src}" alt="${escapeHtml(p.alt)}" />
      <div class="mosaic-caption-row">
        <div class="mosaic-title">${escapeHtml(p.title)}</div>
        <div class="mosaic-loc">${escapeHtml(p.loc)}</div>
      </div>
    `;
    card.addEventListener('click', () => openLightbox(p.src, `${p.title} · ${p.caption}`));
    mosaic.appendChild(card);
  });
}

function populateSchedule(): void {
  const grid = document.getElementById('editionsGrid');
  if (grid) {
    grid.innerHTML = '';
    TIMELINE_TOP.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'edition-card';
      card.innerHTML = `
        <div class="edition-card-img">
          <img class="${item.photoKey !== 'courtyard_bench' ? 'is-portrait-safe' : ''}" src="${PHOTOS[item.photoKey]}" alt="${escapeHtml(item.title)}" />
        </div>
        <div class="edition-card-meta">
          <div class="edition-roman">${escapeHtml(item.roman)}</div>
          <h3 class="edition-title">${escapeHtml(item.title)}</h3>
          <p class="edition-desc">${escapeHtml(item.shortDesc)}</p>
          <button type="button" class="arrow-cta">${escapeHtml(item.cta)} &nearr;</button>
        </div>
      `;
      card.querySelector('.edition-card-img')?.addEventListener('click', () => openTimelineReader(item));
      card.querySelector('.arrow-cta')?.addEventListener('click', () => openTimelineReader(item));
      grid.appendChild(card);
    });
  }

  const arch = document.getElementById('archiveIndex');
  if (arch) {
    arch.innerHTML = '';
    GUIDE_ARTICLES.forEach((art) => {
      const card = document.createElement('article');
      card.className = 'archive-row-card';
      card.innerHTML = `
        <div class="archive-thumb">
          <img class="${art.key !== 'courtyard_bench' ? 'is-portrait-safe' : ''}" src="${PHOTOS[art.key]}" alt="${escapeHtml(art.title)}" />
        </div>
        <div class="archive-copy">
          <div>
            <div class="archive-cat">${escapeHtml(art.cat)} &middot; ${escapeHtml(art.year)}</div>
            <h4 class="archive-title">${escapeHtml(art.pub)}<br/>${escapeHtml(art.title)}</h4>
          </div>
          <button type="button" class="arrow-cta">${art.isRsvpAction ? 'Open RSVP Pass' : 'Read Note'} &nearr;</button>
        </div>
      `;
      card.addEventListener('click', () => {
        if (art.isRsvpAction) {
          openRsvpModal();
        } else {
          openArticleReader(art);
        }
      });
      arch.appendChild(card);
    });
  }
}

function populateVenue(): void {
  const container = document.getElementById('interiorsDossiers');
  if (!container) return;
  container.innerHTML = '';

  VENUE_DOSSIERS.forEach((d) => {
    const row = document.createElement('div');
    row.className = 'dossier-row';

    let interactiveHtml = `<div class="margin-note">${escapeHtml(d.tag1)} &middot; ${escapeHtml(d.tag2)}</div>`;
    if (d.kind === 'copyaddress') {
      interactiveHtml = `
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="code-copy-inline" id="copyAddressBtn">Copy Address for Waze / Grab</button>
          <span class="caption-micro">${escapeHtml(VENUE_ADDRESS)}</span>
        </div>
      `;
    } else if (d.kind === 'swatches') {
      interactiveHtml = `
        <div>
          <div class="earth-swatch-row" role="group" aria-label="Colours of the Day swatches">
            ${COLOURS_OF_THE_DAY.map(
              (sw, idx) =>
                `<button type="button" class="earth-swatch ${idx === 0 ? 'active' : ''}" style="background:${sw.hex}" data-swatch-name="${escapeHtml(sw.name)}" data-swatch-note="${escapeHtml(sw.note)}" aria-label="${escapeHtml(sw.name)}" title="${escapeHtml(sw.name)}"></button>`
            ).join('')}
          </div>
          <p class="swatch-caption-text" id="swatchNoteText">${escapeHtml(COLOURS_OF_THE_DAY[0].name)} — ${escapeHtml(COLOURS_OF_THE_DAY[0].note)}</p>
        </div>
      `;
    } else if (d.kind === 'invitepdf') {
      interactiveHtml = `
        <a class="code-copy-inline" href="${INVITATION_PDF_URL}" target="_blank" rel="noopener">Open Original A5 Invitation (PDF)</a>
      `;
    }

    row.innerHTML = `
      <div class="dossier-photo-frame">
        <img class="${d.roomKey === 'courtyard_bench' ? 'is-courtyard-safe' : 'is-portrait-safe'}" src="${PHOTOS[d.roomKey]}" alt="${escapeHtml(d.title)}" />
      </div>
      <div class="dossier-box">
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="dossier-meta-line">${escapeHtml(d.roomCaption)}</div>
          <h3 class="dossier-title">${escapeHtml(d.title)}</h3>
          <p class="dossier-desc">${escapeHtml(d.desc)}</p>
          <button type="button" class="dossier-expand-btn" aria-expanded="false">+ Practical Details</button>
          <div class="dossier-specs">
            <div class="dossier-specs-inner">
              <div class="dossier-specs-inner-pad">${escapeHtml(d.notes)}</div>
            </div>
          </div>
        </div>
        ${interactiveHtml}
      </div>
    `;

    row.querySelector('.dossier-photo-frame')?.addEventListener('click', () => {
      openLightbox(PHOTOS[d.roomKey], `${d.title} — ${d.roomCaption}`);
    });

    const expandBtn = row.querySelector<HTMLButtonElement>('.dossier-expand-btn');
    const box = row.querySelector<HTMLElement>('.dossier-box');
    expandBtn?.addEventListener('click', () => {
      const open = box?.classList.toggle('expanded') ?? false;
      expandBtn.setAttribute('aria-expanded', String(open));
      expandBtn.textContent = open ? '− Hide Practical Details' : '+ Practical Details';
    });

    const copyBtn = row.querySelector<HTMLButtonElement>('#copyAddressBtn');
    copyBtn?.addEventListener('click', () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(VENUE_ADDRESS).catch(() => {});
      }
      copyBtn.textContent = 'Address Copied ✓';
      setTimeout(() => {
        copyBtn.textContent = 'Copy Address for Waze / Grab';
      }, 2200);
    });

    row.querySelectorAll<HTMLButtonElement>('.earth-swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        row.querySelectorAll('.earth-swatch').forEach((s) => s.classList.toggle('active', s === sw));
        const noteEl = row.querySelector('#swatchNoteText');
        if (noteEl) {
          noteEl.textContent = `${sw.dataset.swatchName} — ${sw.dataset.swatchNote}`;
        }
      });
    });

    container.appendChild(row);
  });
}

function downloadIcs(): void {
  const blob = new Blob([buildIcsContent()], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Suriadeva-Katy-LimaPulo-2027.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openLightbox(src: string, caption: string): void {
  const img = document.getElementById('lightboxImg') as HTMLImageElement | null;
  const cap = document.getElementById('lightboxCap');
  if (img) img.src = src;
  if (cap) cap.textContent = caption;
  document.getElementById('lightboxModal')?.classList.add('open');
}

function openTimelineReader(item: TimelineItem): void {
  const body = document.getElementById('articleSheetBody');
  if (!body) return;
  body.innerHTML = `
    <div class="dossier-meta-line">${escapeHtml(item.roman)}</div>
    <h2 class="dossier-title">${escapeHtml(item.title)}</h2>
    <img class="${item.photoKey !== 'courtyard_bench' ? 'is-portrait-safe' : ''}" src="${PHOTOS[item.photoKey]}" alt="${escapeHtml(item.title)}" />
    <p class="dossier-desc">${escapeHtml(item.shortDesc)}</p>
    <p class="margin-note">${escapeHtml(item.detail)}</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;padding-top:6px;">
      <button type="button" class="contact-submit" id="readerRsvpBtn">RSVP Now</button>
      <button type="button" class="contact-submit contact-submit-outline" id="readerIcsBtn">Add to Calendar (.ICS)</button>
    </div>
  `;
  body.querySelector('#readerRsvpBtn')?.addEventListener('click', openRsvpModal);
  body.querySelector('#readerIcsBtn')?.addEventListener('click', downloadIcs);
  document.getElementById('articleModal')?.classList.add('open');
}

function openArticleReader(art: GuideArticle): void {
  const body = document.getElementById('articleSheetBody');
  if (!body) return;
  body.innerHTML = `
    <div class="dossier-meta-line">${escapeHtml(art.cat)} &middot; ${escapeHtml(art.year)}</div>
    <h2 class="dossier-title">${escapeHtml(art.pub)} ${escapeHtml(art.title)}</h2>
    <img class="${art.key !== 'courtyard_bench' ? 'is-portrait-safe' : ''}" src="${PHOTOS[art.key]}" alt="${escapeHtml(art.title)}" />
    <p class="dossier-desc">${escapeHtml(art.excerpt)}</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;padding-top:6px;">
      <button type="button" class="contact-submit" id="artRsvpBtn">Open RSVP</button>
      <button type="button" class="contact-submit contact-submit-outline" id="artIcsBtn">Add to Calendar (.ICS)</button>
    </div>
  `;
  body.querySelector('#artRsvpBtn')?.addEventListener('click', openRsvpModal);
  body.querySelector('#artIcsBtn')?.addEventListener('click', downloadIcs);
  document.getElementById('articleModal')?.classList.add('open');
}

function mountInlineRsvp(): void {
  const el = document.getElementById('inlineRsvpMount');
  if (!el) return;
  renderRsvpMount({
    container: el,
    prefix: 'inline',
    onDownloadIcs: downloadIcs,
    onOpenDrive: () => switchChapter('drive'),
  });
}

function openRsvpModal(): void {
  if (aboutOpen) toggleAbout(false);
  const body = document.getElementById('articleSheetBody');
  if (!body) return;
  renderRsvpMount({
    container: body,
    prefix: 'modal',
    onDownloadIcs: downloadIcs,
    onOpenDrive: () => {
      closeModals();
      switchChapter('drive');
    },
    onSaved: () => mountInlineRsvp(),
  });
  document.getElementById('articleModal')?.classList.add('open');
}

function closeModals(): void {
  document.getElementById('lightboxModal')?.classList.remove('open');
  document.getElementById('articleModal')?.classList.remove('open');
}

function toggleAbout(force?: boolean): void {
  aboutOpen = typeof force === 'boolean' ? force : !aboutOpen;
  document.getElementById('aboutOverlay')?.classList.toggle('open', aboutOpen);
}

function switchChapter(id: ChapterId): void {
  if (id === currentChapter) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  closeModals();
  if (aboutOpen) toggleAbout(false);

  const stage = document.getElementById('chapterStage');
  stage?.classList.add('switching');
  setTimeout(() => {
    currentChapter = id;
    document.querySelectorAll('.chapter-view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${id}`)?.classList.add('active');

    document.querySelectorAll<HTMLButtonElement>('[data-nav-chapter]').forEach((btn) => {
      if (btn.classList.contains('header-nav-link') || btn.classList.contains('footer-ch-link')) {
        btn.classList.toggle('active', btn.dataset.navChapter === id);
      }
    });

    if (id === 'studio') {
      document.body.classList.remove('chapter-alt');
      if (isAutostart) document.body.classList.add('header-visible');
    } else {
      document.body.classList.add('chapter-alt');
      document.body.classList.add('header-visible');
    }

    window.scrollTo(0, 0);
    if (id === 'drive') {
      driveHubController?.onOpen();
    }
    updateScrollChrome();
    requestAnimationFrame(() => stage?.classList.remove('switching'));
  }, 180);
}

function startAnimationLoop(): void {
  const step = () => {
    Object.values(carouselStates).forEach((st) => {
      const rect = st.wrap.getBoundingClientRect();
      const scrollDrift = (rect.top - window.innerHeight * 0.5) * 0.04;
      st.offset += (st.targetOffset - st.offset) * 0.12;
      const maxSpan = st.track.scrollWidth / 2 || 1200;
      if (st.offset > 0) {
        st.offset -= maxSpan;
        st.targetOffset -= maxSpan;
      }
      if (st.offset < -maxSpan) {
        st.offset += maxSpan;
        st.targetOffset += maxSpan;
      }
      st.track.style.transform = `translate3d(${(st.offset + scrollDrift).toFixed(1)}px, 0, 0)`;
    });
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function bindEvents(): void {
  const curtain = document.getElementById('introCurtain');
  const openInvite = () => {
    soundtrackController?.startFromGesture();
    document.body.classList.add('autostart', 'header-visible');
    curtain?.classList.add('settled');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  curtain?.addEventListener('click', openInvite);
  curtain?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openInvite();
    }
  });
  document.getElementById('enterInviteBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openInvite();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-nav-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = btn.dataset.navChapter as ChapterId;
      switchChapter(ch);
    });
  });

  document.getElementById('aboutToggleBtn')?.addEventListener('click', () => toggleAbout());
  document.getElementById('aboutCloseBtn')?.addEventListener('click', () => toggleAbout(false));
  document.getElementById('aboutOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) toggleAbout(false);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-about-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.aboutAction;
      toggleAbout(false);
      if (action === 'rsvp') openRsvpModal();
      if (action === 'schedule') switchChapter('editions');
      if (action === 'venue') switchChapter('interiors');
    });
  });

  document.getElementById('headerRsvpBtn')?.addEventListener('click', openRsvpModal);
  document.getElementById('heroRsvpBtn')?.addEventListener('click', () => {
    document.getElementById('rsvpSection')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-action="download-ics"]').forEach((btn) => {
    btn.addEventListener('click', downloadIcs);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-action="open-rsvp"]').forEach((btn) => {
    btn.addEventListener('click', openRsvpModal);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-action="close-modals"]').forEach((btn) => {
    btn.addEventListener('click', closeModals);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-action="scroll-top"]').forEach((btn) => {
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  });
  document.getElementById('backToTopBtn')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-menu-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.menuTab as 'standard' | 'vegetarian';
      renderMenu(tab);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.chron-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.chron-row');
      if (!row) return;
      const opening = !row.classList.contains('open');
      document.querySelectorAll('.chron-row').forEach((r) => {
        r.classList.remove('open');
        const b = r.querySelector('.chron-btn');
        b?.setAttribute('aria-expanded', 'false');
        const icon = r.querySelector('.chron-btn span:last-child');
        if (icon) icon.textContent = '+';
      });
      if (opening) {
        row.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        const icon = btn.querySelector('span:last-child');
        if (icon) icon.innerHTML = '&minus;';
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-filter-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.dataset.filterTag;
      document.querySelectorAll<HTMLButtonElement>('[data-filter-tag]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll<HTMLElement>('.mosaic-item').forEach((item) => {
        item.classList.toggle('is-filtered-out', tag !== 'all' && item.dataset.tag !== tag);
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [id, deltaStr] = (btn.dataset.nudge || '').split(':');
      if (carouselStates[id]) carouselStates[id].targetOffset += Number(deltaStr);
    });
  });

  document.querySelectorAll<HTMLImageElement>('img[data-lightbox-cap]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.src, img.dataset.lightboxCap || img.alt));
  });

  document.getElementById('lightboxModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModals();
  });
  document.getElementById('articleModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModals();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModals();
      if (aboutOpen) toggleAbout(false);
    }
  });
  window.addEventListener('scroll', updateScrollChrome, { passive: true });
}

// Bootstrap
renderAppShell();
buildIntroChars();
renderMenu(activeMenuTab);
initCarousel('c1', CAROUSEL_1);
initCarousel('c2', CAROUSEL_2);
populateGallery();
populateSchedule();
populateVenue();
mountInlineRsvp();
const driveMount = document.getElementById('driveHubMount');
if (driveMount) {
  driveHubController = mountDriveHub(driveMount);
}
const soundtrackRoot = document.getElementById('soundtrackRoot');
if (soundtrackRoot) {
  soundtrackController = mountSoundtrackControl(soundtrackRoot);
}
tickCountdown();
setInterval(tickCountdown, 15000);
bindEvents();
startAnimationLoop();

if (isAutostart) {
  document.body.classList.add('autostart', 'header-visible');
  document.getElementById('introCurtain')?.classList.add('settled');
} else {
  requestAnimationFrame(() => {
    document.getElementById('heroWordmark')?.classList.add('revealed');
    document.getElementById('introCurtain')?.classList.add('loaded');
    document.querySelectorAll('#introBioText .char-reveal').forEach((el) => el.classList.add('on'));
  });
}
updateScrollChrome();
