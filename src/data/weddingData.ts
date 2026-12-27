export interface PhotoItem {
  key: keyof typeof PHOTOS;
  src: string;
  alt: string;
  caption: string;
  meta: string;
  tag: 'heritage' | 'golden' | 'courtyard';
  title: string;
  loc: string;
  col: 0 | 1 | 2;
  portraitSafe?: boolean;
}

export interface TimelineItem {
  time: string;
  title: string;
  shortDesc: string;
  detail: string;
  roman: string;
  photoKey: keyof typeof PHOTOS;
  cta: string;
}

export interface MenuDish {
  name: string;
  note: string;
  spicy?: boolean;
}

export interface MenuSection {
  id: 'standard' | 'vegetarian';
  label: string;
  subtitle: string;
  appetiser: MenuDish[];
  starter: MenuDish[];
  mains: MenuDish[];
  riceNote: string;
  dessert: MenuDish[];
  drinks: MenuDish[];
}

export interface GuideArticle {
  cat: string;
  pub: string;
  title: string;
  key: keyof typeof PHOTOS;
  year: string;
  excerpt: string;
  isRsvpAction?: boolean;
}

export interface VenueDossier {
  id: string;
  title: string;
  roomKey: keyof typeof PHOTOS;
  roomCaption: string;
  desc: string;
  notes: string;
  tag1: string;
  tag2: string;
  kind: 'info' | 'copyaddress' | 'swatches' | 'invitepdf';
}

export const PHOTOS = {
  lift_red: './assets/aistudio/0__19__4b1cc74f.jpg',
  run_red: './assets/aistudio/0__18__7518beac.jpg',
  bird_flex: './assets/aistudio/0__23__41764bab.jpg',
  golden_nose: './assets/aistudio/0__2__8e2bb92c.jpg',
  jetty_twirl: './assets/aistudio/0__8__10133bc6.jpg',
  courtyard_bench: './assets/aistudio/0__32__04165ccf.jpg',
  bw_close: './assets/aistudio/0__46__70a40339.jpg',
} as const;

export const INVITATION_PDF_URL = './assets/aistudio/Sulam_and_Kamcheng_-_invitation_A5_2_7afff7f1.pdf';

export const VENUE_ADDRESS = 'LimaPulo Terrace, 27 Jalan Tong Shin, Bukit Bintang, 50200 Kuala Lumpur';

export const COLOURS_OF_THE_DAY = [
  { hex: '#A9D6E8', name: 'Sky Porcelain', note: 'Soft Peranakan sky blue — echoes vintage kamcheng enamel & ceiling beams.' },
  { hex: '#E05A84', name: 'Bougainvillea Rose', note: 'Vibrant Nyonya cosmos pink — like the flowers outside the courtyard door.' },
  { hex: '#EE8670', name: 'Heritage Coral', note: 'Weathered terracotta & coral plaster — matches our favourite red wall.' },
  { hex: '#EF9B45', name: 'Marigold Spice', note: 'Warm tangerine marigold — inspired by turmeric, kerabu & sunset laughter.' },
  { hex: '#8AA24C', name: 'Pandan Leaf', note: 'Fresh pandan & olive green — effortlessly festive, hides curry splashes well.' },
] as const;

export const MENU_DATA: Record<'standard' | 'vegetarian', MenuSection> = {
  standard: {
    id: 'standard',
    label: 'Classic Feast',
    subtitle: 'Full Heritage Spread · Served in Sharing Platters with Rice',
    appetiser: [
      {
        name: 'Bakwan Jagung (Cut Half)',
        note: 'Crispy golden corn fritters, halved for effortless snacking — scientifically proven to vanish fast.',
      },
      {
        name: 'Pai Tee (Vegetarian)',
        note: 'Crisp Nyonya top-hat pastry cups filled with savoury turnip & veggies.',
      },
    ],
    starter: [
      {
        name: 'Mini Nyonya Laksa',
        note: 'Fragrant, rich coconut curry laksa in a starter bowl — just enough to awaken the appetite.',
        spicy: true,
      },
    ],
    mains: [
      { name: 'Ayam Kuah Berempah', note: 'Slow-simmered spiced herb chicken gravy that demands extra rice.' },
      { name: 'Cili Garam Fish Fillet', note: 'Crisp salt-and-chilli fish fillet tossed with fragrant aromatics.', spicy: true },
      { name: 'Curry Lamb', note: 'Rich, tender heritage lamb curry — guaranteed to demand a second bowl of rice.', spicy: true },
      { name: 'Kangkung Masak Lemak', note: 'Water spinach bathed in creamy spiced coconut gravy.' },
      { name: 'Stir-Fry Eggplant', note: 'Wok-charred brinjal glazed with savoury garlic sauce.' },
    ],
    riceNote: 'Food is served in sharing platters with generous bowls of plain rice — no judgement on second helpings.',
    dessert: [
      { name: 'Sago', note: 'Chilled classic sago dessert to cool down after all that spice.' },
      { name: 'Kuih Nyonya (Start to End)', note: 'Assorted heritage Nyonya kuih flowing nonstop from 3:30 pm right through to the end of the night.' },
    ],
    drinks: [
      { name: 'Iced Lemon Tea (Free Flow)', note: 'Unlimited refills. Please hydrate responsibly before the games and dancing begin.' },
      { name: 'Kombucha (Game Sessions)', note: 'No alcohol planned for now — probably kombucha instead during the game sessions. More probiotics as we are ageing!' },
    ],
  },
  vegetarian: {
    id: 'vegetarian',
    label: 'Vegetarian',
    subtitle: 'Dedicated Meat-Free Spread · Served in Sharing Platters with Rice',
    appetiser: [
      {
        name: 'Bakwan Jagung (Cut Half)',
        note: 'The same irresistible crispy corn fritters, cut in half — equality begins at the appetiser.',
      },
      {
        name: 'Pai Tee (Vegetarian)',
        note: 'Crunchy Nyonya pastry cups piled high with fragrant braised vegetables.',
      },
    ],
    starter: [
      {
        name: 'Mini Nyonya Laksa',
        note: 'Comforting starter bowl of aromatic Nyonya laksa broth before the main feast.',
        spicy: true,
      },
    ],
    mains: [
      { name: 'Tofu Mushroom Pongteh', note: 'Savoury Nyonya braised tofu and mushrooms in fermented soybean gravy.' },
      { name: 'Stir-Fry Eggplant', note: 'Silky wok-fried eggplant packed with roasted garlic punch.' },
      { name: 'Cili Garam Tempe & Potato', note: 'Crunchy golden tempeh and potato cubes tossed in chilli and sea salt.', spicy: true },
      { name: 'Kangkung Masak Lemak', note: 'Velvety coconut-simmered water spinach with turmeric warmth.' },
      { name: 'Veggie Fry Egg', note: 'Fluffy house-style fried egg with veggies — the ultimate rice companion.' },
    ],
    riceNote: 'Food is served in sharing platters with plain rice — ask the table for extra pongteh sauce.',
    dessert: [
      { name: 'Sago', note: 'Chilled classic sago dessert to finish off the feast sweetly.' },
      { name: 'Kuih Nyonya (Start to End)', note: 'Assorted heritage Nyonya kuih served continuously from the start right through to the end.' },
    ],
    drinks: [
      { name: 'Iced Lemon Tea (Free Flow)', note: 'Bottomless citrus fuel for cheering on the dance floor (and surviving the games).' },
      { name: 'Kombucha (Game Sessions)', note: 'No alcohol planned for now — probably kombucha instead during the game sessions. More probiotics as we are ageing!' },
    ],
  },
};

export const TIMELINE_TOP: TimelineItem[] = [
  {
    roman: 'Act I · 3:30 pm – 5:00 pm',
    time: '3:30 pm',
    title: 'Photoshoot Sessions & Golden Light',
    shortDesc:
      'Arrive early while the hair is fresh, nibble on Kuih Nyonya (flowing start to end!), and grab your finest lighting before dinner steals everyone’s focus.',
    detail:
      'Best advice: come freshly powdered and catch us for portraits while we still remember how to pose calmly, with zero rushing before dinner begins at 5:00 pm.',
    photoKey: 'bird_flex',
    cta: 'Photo Session Notes',
  },
  {
    roman: 'Act II · 5:00 pm – 7:00 pm',
    time: '5:00 pm',
    title: 'Celebration, Toasts & The Serious Feast',
    shortDesc:
      'Bakwan Jagung & Pai Tee first, a starter bowl of Mini Nyonya Laksa, then Ayam Kuah Berempah, Cili Garam Fish, Curry Lamb, Tofu Mushroom Pongteh, Kuih Nyonya, and free-flow iced lemon tea.',
    detail:
      'A proper Registration of Marriage celebration inside LimaPulo Terrace’s charming vintage shophouse dining room. Expect warm heritage character, nostalgic floorboards, and plates emptied down to the last drop of Kuah Berempah.',
    photoKey: 'run_red',
    cta: 'Dinner & Seating Notes',
  },
  {
    roman: 'Act III · After 7:00 pm',
    time: '7:00 pm+',
    title: 'Couple Videos, Games, Music & Dance!',
    shortDesc:
      'Bring out the slightly embarrassing clips, competitive party games (with kombucha — no alcohol planned for now, more probiotics as we are ageing!), and loud sing-alongs. Leave the groom aside for dancing; Katy takes all requests.',
    detail:
      'Official House Rule #1: Suriadeva has permanently retired from dance floor duty. He deeply appreciates the creativity, courage, and athletic skill of everyone else — strictly from a safe distance with a glass of iced lemon tea or kombucha. Official House Rule #2: Katy is enthusiastically available for a dance at any moment. Form an orderly queue.',
    photoKey: 'jetty_twirl',
    cta: 'Dance Floor Rules',
  },
];

export const GALLERY_PHOTOS: PhotoItem[] = [
  {
    key: 'lift_red',
    src: PHOTOS.lift_red,
    alt: 'Suriadeva lifting Katy Lee high into the air against a giant weathered terracotta-red wall',
    caption: 'Celebration preview — Suriadeva doing his finest heavy lifting',
    meta: 'Terracotta Wall · Heritage Roll 01',
    tag: 'heritage',
    title: 'Lifted in Terracotta Light',
    loc: 'Red Plaster Wall · KL Heritage Roll',
    col: 0,
    portraitSafe: true,
  },
  {
    key: 'bird_flex',
    src: PHOTOS.bird_flex,
    alt: 'Katy flexing her arm playfully at Suriadeva under a paradise flycatcher mural on a weathered yellow shophouse wall',
    caption: 'Katy explaining who actually carries the relationship (and the camera bag)',
    meta: 'Yellow Shophouse Mural · Heritage Roll 02',
    tag: 'heritage',
    title: 'The Arm-Wrestle Negotiator',
    loc: 'Shophouse Mural · Malaysia',
    col: 1,
    portraitSafe: true,
  },
  {
    key: 'golden_nose',
    src: PHOTOS.golden_nose,
    alt: 'Warm golden-hour close-up of Katy and Suriadeva smiling nose to nose with sunlight glowing through their hair',
    caption: 'Actual photographic evidence that he smiles nicely when not asked to dance',
    meta: 'Golden Hour · Close Study 03',
    tag: 'golden',
    title: 'Nose-to-Nose in Amber Light',
    loc: 'Waterfront Dusk · 18:10',
    col: 2,
    portraitSafe: true,
  },
  {
    key: 'run_red',
    src: PHOTOS.run_red,
    alt: 'Katy running joyfully toward a laughing Suriadeva in suspenders in front of a coral-red textured wall',
    caption: 'POV: Someone yelled “Bakwan Jagung is on the table!”',
    meta: 'Terracotta Wall · Heritage Roll 04',
    tag: 'heritage',
    title: 'Sprint Toward Dinner',
    loc: 'Coral Wall · Pre-Wedding Roll',
    col: 0,
    portraitSafe: true,
  },
  {
    key: 'courtyard_bench',
    src: PHOTOS.courtyard_bench,
    alt: 'Quiet heritage courtyard with sage-blue wooden door, ornate wrought-iron bench, and cascading pink bougainvillea',
    caption: 'Same vibe as our venue: vintage plaster, real charm, and blooming bougainvillea',
    meta: 'Old Quarter Courtyard · Study 05',
    tag: 'courtyard',
    title: 'Bougainvillea & Limewash',
    loc: 'Heritage Courtyard · Morning Light',
    col: 1,
    portraitSafe: false,
  },
  {
    key: 'jetty_twirl',
    src: PHOTOS.jetty_twirl,
    alt: 'Katy spinning cheerfully while holding Suriadeva’s hand walking along a sunny concrete jetty by the water',
    caption: 'Notice who is twirling and who is walking in a dignified straight line',
    meta: 'Jetty Promenade · Golden Hour 06',
    tag: 'golden',
    title: 'The Exact Dance Dynamic, Documented',
    loc: 'Old Concrete Jetty · Golden Hour',
    col: 2,
    portraitSafe: true,
  },
  {
    key: 'bw_close',
    src: PHOTOS.bw_close,
    alt: 'Intimate black-and-white portrait of Katy’s ringed hand resting on Suriadeva’s linen shoulder',
    caption: 'Quiet proof that behind all the jokes, we really hit the jackpot',
    meta: 'Monochrome Frame · Study 07',
    tag: 'courtyard',
    title: 'Silver Gelatin Promise',
    loc: 'By the Water · Monochrome',
    col: 0,
    portraitSafe: true,
  },
];

export const CAROUSEL_1 = [
  { key: 'run_red' as const, w: 460, caption: 'POV: First plate of Bakwan Jagung hits the table', meta: 'Heritage Roll · Terracotta Wall' },
  { key: 'bird_flex' as const, w: 440, caption: 'Negotiating chore division under the paradise flycatcher', meta: 'Shophouse Mural · Malaysia' },
  { key: 'golden_nose' as const, w: 460, caption: 'Pure gold light & big Valentine’s energy', meta: 'Golden Hour · Close Portrait' },
  { key: 'courtyard_bench' as const, w: 480, caption: 'Old plaster, bright bougainvillea, timeless soul', meta: 'Courtyard Study · Morning' },
  { key: 'jetty_twirl' as const, w: 460, caption: 'Katy dancing. Suriadeva supervising safely.', meta: 'Waterfront Jetty · Dusk' },
  { key: 'lift_red' as const, w: 440, caption: 'Joyful lift-off against the red plaster wall', meta: 'Terracotta Wall · Roll II' },
];

export const CAROUSEL_2 = [
  { key: 'bw_close' as const, w: 440, caption: 'A quiet monochrome moment between the laughs', meta: 'Black & White · Film Study' },
  { key: 'jetty_twirl' as const, w: 470, caption: 'Holding hands straight into Valentine’s Day 2027', meta: 'Jetty Walk · Golden Hour' },
  { key: 'courtyard_bench' as const, w: 450, caption: 'Vintage architecture — patina included free of charge', meta: 'Limewash & Bougainvillea' },
  { key: 'lift_red' as const, w: 460, caption: 'Joy, loud laughter & questionable acoustics', meta: 'Terracotta Wall · Series II' },
  { key: 'bird_flex' as const, w: 440, caption: 'Flexing for the photographer (and the curry lamb)', meta: 'Weathered Yellow Shophouse' },
  { key: 'golden_nose' as const, w: 450, caption: 'Suriadeva & Katy Lee · 14 February 2027', meta: 'Kuala Lumpur' },
];

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    cat: 'Heritage Venue',
    pub: 'LimaPulo Terrace:',
    title: 'An Old-School KL Shophouse Full of Soul',
    key: 'courtyard_bench',
    year: 'Bukit Bintang',
    excerpt:
      'LimaPulo Terrace sits along Jalan Tong Shin in the heart of Bukit Bintang. Expect warm vintage tiles, creaky timber charm, generous family-style hospitality, and unforgettable heritage dishes — see the Venue & Attire tab for full access notes.',
  },
  {
    cat: 'Dance Policy',
    pub: 'Official Notice:',
    title: 'Please Leave the Groom Aside for Dancing',
    key: 'jetty_twirl',
    year: 'After 7 PM',
    excerpt:
      'Suriadeva has issued a formal statement: he deeply enjoys admiring the creativity, bravery, and rhythmic talent of others from a respectful seated distance. Pulling him onto the dance floor will result in awkward nodding. The bride (Katy), however, is joyfully available for a dance anytime — zero persuasion required.',
  },
  {
    cat: 'Evening Flow',
    pub: 'Timing Guide:',
    title: 'Arrive Early for Golden-Hour Portraits',
    key: 'golden_nose',
    year: '14 Feb 2027',
    excerpt:
      'Doors officially open at 3:30 pm for relaxed photoshoot sessions before dinner kicks off at 5:00 pm and games, videos & dancing roll after 7:00 pm. Come early if you want great portraits with us — come by 5:00 pm if you are mainly here for the Bakwan Jagung.',
  },
  {
    cat: 'Dress Code',
    pub: 'Attire & Heels:',
    title: 'Nyonya Kebaya, Dresses & Formal Attire',
    key: 'bird_flex',
    year: '5 Colours',
    excerpt:
      'Ladies: Nyonya kebaya or an elegant dress. Gentlemen: formal attire (vintage suspenders earn bonus smiles from Suriadeva). Block heels, flats, or wedges pair wonderfully with the vintage wooden floorboards.',
  },
  {
    cat: 'Feast Preview',
    pub: 'Standard Table:',
    title: 'Curry Lamb, Kuah Berempah & Free-Flow Tea',
    key: 'run_red',
    year: 'Dinner',
    excerpt:
      'Appetiser: Bakwan Jagung (cut half) & Pai Tee (vegetarian). Starter: Mini Nyonya Laksa. Mains (served with rice): Ayam Kuah Berempah, Cili Garam Fish Fillet, Curry Lamb, Kangkung Masak Lemak & Stir-Fry Eggplant. Dessert: Sago & Kuih Nyonya flowing start to end. Drinks: Free-flow Iced Lemon Tea — no alcohol planned for now, probably kombucha during the game sessions for extra probiotics as we are ageing!',
  },
  {
    cat: 'Vegetarian',
    pub: 'Dedicated Table:',
    title: 'Tofu Mushroom Pongteh & Tempe Cili Garam',
    key: 'courtyard_bench',
    year: 'Meat-Free',
    excerpt:
      'Nobody leaves hungry. Appetisers & starter include Bakwan Jagung (cut half), Pai Tee (vegetarian), and Mini Nyonya Laksa. Mains (with rice): Tofu Mushroom Pongteh, Stir-Fry Eggplant, Cili Garam Tempe & Potato, Kangkung Masak Lemak, and Veggie Fry Egg — finished with Sago & all-evening Kuih Nyonya.',
  },
  {
    cat: 'Valentine’s Day',
    pub: '14 Feb 2027:',
    title: 'Yes, We Took Over Your Sunday Plans',
    key: 'lift_red',
    year: 'Bukit Bintang',
    excerpt:
      'We politely rescued everyone from overpriced Valentine’s set menus and replaced them with a hilarious Bukit Bintang feast full of spicy curry, loud laughter, and old-school hospitality. Bring your date — or find a dance partner (Katy is booked in rotation).',
  },
  {
    cat: 'Parking & Grab',
    pub: 'Jalan Tong Shin:',
    title: 'Drop Off Right Outside, Skip the Hunting',
    key: 'bw_close',
    year: 'KL City',
    excerpt:
      'Bukit Bintang parking builds character — and tests patience. Grab or taxi drop-off directly at 27 Jalan Tong Shin is by far the smoothest move. If driving, nearby public garages sit a short stroll away along Changkat and Jalan Alor.',
  },
  {
    cat: 'RSVP Desk',
    pub: 'Reply Kindly:',
    title: 'Confirm Menu & Dance Role',
    key: 'golden_nose',
    year: 'By Jan 7',
    excerpt:
      'As this is a small-scale celebration in a cosy hall with limited seating, we kindly limit each invitation to a maximum of 2 guests (please include your +1’s name) — sincere apologies for the limitation! Confirm your menu choice, dance allegiance, and view your guest pass.',
    isRsvpAction: true,
  },
];

export const VENUE_DOSSIERS: VenueDossier[] = [
  {
    id: 'heritage-stairs',
    title: 'The Venue · First Floor, No Lift',
    roomKey: 'courtyard_bench',
    roomCaption: 'LimaPulo Terrace · 27 Jalan Tong Shin, Bukit Bintang, Kuala Lumpur',
    desc: 'An intimate, old-school Malaysian shophouse restaurant full of patina, warm wood, and nostalgic soul. Not a shiny glasshouse. Not a marble hotel ballroom. Please don’t act surprised — just bring your appetite, climb one short flight of vintage stairs, and soak in the charm.',
    notes: 'Location: 1st Floor (Staircase access only — zero lifts) · Doors open 3:30 pm for photos · Please let us know in your RSVP note if you need an extra friendly hand on the steps.',
    tag1: 'Vintage Shophouse',
    tag2: 'No Lift · 1st Floor',
    kind: 'copyaddress',
  },
  {
    id: 'evening-programme',
    title: 'Evening Flow · Photos, Feast & Dance',
    roomKey: 'jetty_twirl',
    roomCaption: 'Sunday, 14 February 2027 · Valentine’s Edition',
    desc: '3:30 pm – 5:00 pm: Photoshoot sessions. 5:00 pm – 7:00 pm: Celebration & family-style dinner. After 7:00 pm: Couple’s videos, games, music, and dancing! Remember: leave Suriadeva comfortably off the dance floor — Katy will happily dance with you anytime.',
    notes: '3:30–5:00 pm Photoshoot · 5:00–7:00 pm Celebration & Dinner · 7:00 pm+ Videos, Games, Music & Dance · Free-flow iced lemon tea runs all night.',
    tag1: '3:30 pm Start',
    tag2: 'Team Katy vs. Team Suri',
    kind: 'info',
  },
  {
    id: 'attire-swatches',
    title: 'Dress Code · Colours of the Day',
    roomKey: 'bird_flex',
    roomCaption: 'Ladies: Nyonya kebaya or elegant dress · Gentlemen: Formal attire',
    desc: 'Straight from our Sulam & Kamcheng digital invitation — pick any shade (or mix them all like a true Peranakan pro): Sky Porcelain, Bougainvillea Rose, Heritage Coral, Marigold Spice, and Pandan Leaf. Comfortable shoes keep you moving through games and dancing all evening.',
    notes: 'Colours match our floral digital invitation · Climate note: Cozy indoor KL shophouse dining with warm evening vibes; bring a smile and room for Sago & Kuih Nyonya.',
    tag1: 'Peranakan Palette',
    tag2: 'Comfortable Footwear',
    kind: 'swatches',
  },
  {
    id: 'keepsake-card',
    title: 'Digital Invitation · Sulam & Kamcheng',
    roomKey: 'run_red',
    roomCaption: 'Download or view the digital invitation PDF',
    desc: 'Together with their families — Suriadeva (son of Vannimuthu & Munusi) and Katy Lee (daughter of Subramaniam & Lee Wan Chin) request the pleasure of your company for their Celebration of Union in conjunction with their Registration of Marriage.',
    notes: 'Digital Invitation PDF · Sunday, 14 February 2027 · 3:30 pm onwards · LimaPulo Terrace, 27 Jalan Tong Shin, Bukit Bintang, Kuala Lumpur.',
    tag1: 'Digital PDF',
    tag2: 'Double Happiness 囍',
    kind: 'invitepdf',
  },
];
