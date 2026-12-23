// ============================================================
// KANAPUTZ OBSERVATORY — Content Data (v12 Wave-Tagged)
// ============================================================
// 5 waves, time-only release (design brief v12).
// Every item carries { wave, releaseDay } — releaseDay is the drip
// offset (in days) from that wave's start. WaveSystem.getVisibleContent
// filters by both. 31 terminal sightings (12+6+6+7+0).
//
// CONTENT SOURCES OF TRUTH (Dropbox / observatory design /
// "text assets for observatory"): pinboard-content-map.xlsx,
// notepad-content-map.docx, map-dots.xlsx, terminal-content-map.xlsx,
// tapes-content-map.docx. Edit those, then
// regenerate these blocks — do not hand-edit texts here.

// ===== TERMINAL SIGHTINGS (31 entries across waves 1–4: 12 / 6 / 6 / 7) =====
// Source of truth: terminal-content-map.xlsx, sheet "Sightings" (row order = display order).
const SIGHTINGS = [
  // Wave 1
  { wave: 1, releaseDay: 0, date: '2024-09-05', time: '10:14:33', location: 'LAX-07 / LOS ANGELES-US', observer: 'R-01', type: 'Type 1', description: 'First confirmed visual. Small specimen moved at impossible speed across a market entrance. Stopped abruptly at a flower growing through a pavement crack. Remained motionless 47 sec. Then vanished.' },
  { wave: 1, releaseDay: 0, date: '2024-09-12', time: '01:23:08', location: 'MUM-02 / MUMBAI-IN', observer: 'R-19', type: 'Type 4', description: 'Large-mouthed specimen detected near arguing couple outside train station. Opened mouth wide — appeared to inhale surrounding atmosphere. Couple stopped arguing within 12 sec. Specimen visibly inflated to approx 1.5x resting volume. Waddled away.' },
  { wave: 1, releaseDay: 0, date: '2024-09-16', time: '23:09:37', location: 'PAR-12 / PARIS-FR', observer: 'R-18', type: 'Type 4', description: 'Montmartre sighting. Large-mouthed specimen stopped in front of a closed pastry shop below Place du Tertre. Stood at the lit window for 6 min, face against the glass, mouth open. Did not react to passers-by. Left only when the display light went out. Still in the quarter before dawn.' },
  { wave: 1, releaseDay: 0, date: '2024-09-18', time: '23:55:17', location: 'LON-05 / LONDON-UK', observer: 'R-31', type: 'Type 2', description: 'Specimen raised arms dramatically, extended tongue, performed aggressive hip display toward two arguing pedestrians. Neither pedestrian alarmed. Both laughing within 4 sec. Specimen continued display for 20 sec after conflict resolved.' },
  { wave: 1, releaseDay: 2, date: '2024-09-25', time: '14:10:00', location: 'TOK-08 / TOKYO-JP', observer: 'R-09', type: 'Type 1', description: 'Small specimen crossed a noodle alley end to end in under 2 sec. Froze behind a drainpipe at a paper lantern dripping rainwater. Remained motionless 38 sec, watching the drops. Alley camera caught the dorsal spines only.' },
  { wave: 1, releaseDay: 3, date: '2024-10-08', time: '03:53:08', location: 'MAD-06 / MADRID-ES', observer: 'R-33', type: 'Type 4', description: 'Type 4 inflation event near an arguing couple outside a metro exit. Approx 2x volume. Couple walked off together. Deflation took 45 sec.' },
  { wave: 1, releaseDay: 5, date: '2024-10-12', time: '06:45:00', location: 'BJS-04 / BEIJING-CN', observer: 'R-26', type: 'Type 2', description: 'Type 2 specimen attempted to intimidate a street cat in a hutong lane. Arms raised, tongue extended, hips shaking. Cat unimpressed. Specimen escalated — performed headbutt charge at a flower pot. Got dizzy. Flexed proudly.' },
  { wave: 1, releaseDay: 7, date: '2024-10-17', time: '01:45:33', location: 'BER-03 / BERLIN-DE', observer: 'R-22', type: 'Type 3', description: 'Type 3 detected near subway busker playing guitar. Began involuntary rhythm sway. Full-body movement escalated within 30 sec. Tail swept umbrella stand into the street. Busker incorporated chaos into performance. Crowd doubled.' },
  { wave: 1, releaseDay: 7, date: '2024-10-19', time: '22:52:42', location: 'BKK-05 / BANGKOK-TH', observer: 'R-27', type: 'Type 4', description: 'Talat Noi, shophouse lane, first light. Specimen "Muncha" stationed beside a food cart while two vendors argued over a pitch. Inflation approx 1.5x. Both laughing within 20 sec. Specimen then approached the street camera and inspected the lens at close range.' },
  { wave: 1, releaseDay: 9, date: '2024-10-21', time: '09:40:00', location: 'ELS-02 / EL SEGUNDO-US', observer: 'R-24', type: 'Type 3', description: 'Type 3 specimen alone on Main Street after closing, swaying at a lit shop window — a radio left on inside. Tail displacement struck a mailbox twice, in time. Specimen appeared unaware. Street camera confirmed: first full-body capture.' },
  { wave: 1, releaseDay: 12, date: '2024-10-25', time: '00:55:21', location: 'CHI-03 / CHICAGO-US', observer: 'R-16', type: 'Type 2', description: 'Mr Q confronted group of teenagers playing loud music. Performed concert mode: jumping, arm-waving, butt-shaking. Started involuntary crowd wave among teenagers. All parties laughing within 15 sec.' },
  { wave: 1, releaseDay: 12, date: '2024-10-26', time: '01:22:14', location: 'NYC-07 / NEW YORK-US', observer: 'R-31', type: 'Type 1', description: 'Specimen "Fugu" — sprint-to-tenderness cycle confirmed. Explosive sprint down platform, sudden freeze at sight of sleeping kitten near ventilation grate. Full tender pause: 62 sec.' },
  // Wave 2
  { wave: 2, releaseDay: 0, date: '2024-10-31', time: '02:33:49', location: 'BKK-05 / BANGKOK-TH', observer: 'R-27', type: 'Type 4', description: 'Muncha positioned near hospital entrance. Antennae vibrating continuously. Absorbed ambient emotional weight for 8 min — longest recorded session. Inflation gradual, stopping at 1.2x resting volume. ENERGY STATUS: DIMINISHED — slow deflation, squeaking sounds weak.' },
  { wave: 2, releaseDay: 2, date: '2024-11-02', time: '04:07:29', location: 'NYC-07 / NEW YORK-US', observer: 'R-31', type: 'Type 1', description: 'Fugu sat in front of a garden lantern for most of the night. No sprint. Appeared fascinated — and exhausted. ENERGY STATUS: DIMINISHED.' },
  { wave: 2, releaseDay: 4, date: '2024-11-04', time: '01:14:55', location: 'MNL-04 / MANILA-PH', observer: 'R-12', type: 'Type 4', description: 'Muncha positioned between stressed office worker and vending machine. Antennae vibrating. Attempted to absorb what appeared to be ambient frustration. Barely inflated. ENERGY STATUS: DIMINISHED.' },
  { wave: 2, releaseDay: 5, date: '2024-11-05', time: '23:12:09', location: 'CHI-03 / CHICAGO-US', observer: 'R-16', type: 'Type 2', description: 'Mr Q charged a bag thief head-first at full speed outside a pharmacy. Thief went down, bag dropped, returned to an elderly woman. Mr Q stayed on the ground 40 sec after impact. Left without his victory pose. First time on record.' },
  { wave: 2, releaseDay: 6, date: '2024-11-06', time: '02:58:16', location: 'NYC-11 / NEW YORK-US', observer: 'R-31', type: 'Type 1', description: 'Fugu motionless on a newsstand roof in Times Square for 9 min, facing a single billboard. Lifted his head each time one ad came round: Taiwan — lanterns, a night market. Ignored everything else. Left slowly. ENERGY STATUS: DIMINISHED.' },
  { wave: 2, releaseDay: 7, date: '2024-11-07', time: '22:07:33', location: 'TOK-08 / TOKYO-JP', observer: 'R-09', type: null, description: 'Groovix and Mr Q side by side under a street light for 18 min. No interaction. Groovix swaying without visible rhythm. Mr Q silent — first recorded non-performance. ENERGY STATUS: DIMINISHED — both.' },
  // Wave 3
  { wave: 3, releaseDay: 0, date: '2024-11-08', time: '05:12:40', location: 'TPE-07 / TAIPEI-TW', observer: 'R-14', type: 'Type 1', description: 'Fugu back at the same street lanterns, third night running. Alone. No sprint. Before leaving he turned and faced north. Held it for 3 min. ENERGY STATUS: DIMINISHED.' },
  { wave: 3, releaseDay: 1, date: '2024-11-12', time: '21:45:33', location: 'FUK-02 / FUKUOKA-JP', observer: 'R-22', type: 'Type 2', description: 'Mr Q appeared on the harbour wall in a flash of light. No approach seen on any camera. Performed for dock workers for 2 min, stopped mid-routine. Turned south-west. Second flash — gone. Reported in Osaka three days ago, 480 km away. ENERGY STATUS: DIMINISHED.' },
  { wave: 3, releaseDay: 3, date: '2024-11-18', time: '03:28:51', location: 'TPE-30 / TAIPEI-TW', observer: 'R-14', type: null, description: 'Muncha found Fugu on a riverside path. First time two are recorded together in this city. No feeding, no sprint. They stood side by side for 7 min, then both faced north.' },
  { wave: 3, releaseDay: 4, date: '2024-11-20', time: '03:17:58', location: '------ / ??????-??', observer: '---', type: '-------', description: '%%SIGNAL ANOMALY. NO OBSERVER ON RECORD. CLOCK HELD AT THIS READING.%%', isAnomaly: true },
  { wave: 3, releaseDay: 5, date: '2024-11-24', time: '01:14:55', location: 'TPE-25 / TAIPEI-TW', observer: 'R-31', type: 'Type 1', description: 'Fugu crossed the city northward in short sprints, the stops between them getting shorter. A man followed him on foot for close to 3 hours, carrying a tape recorder — not one of ours. Lost sight of both north of the river.' },
  { wave: 3, releaseDay: 6, date: '2024-11-28', time: '01:55:08', location: 'TPE-07 / TAIPEI-TW', observer: 'R-14', type: null, description: 'Groovix, Fugu, Muncha, Mr Q. Small park, north of the city. First joint sighting of all four. Duration: 12 min 44 sec. No performance, no dance, no sprint. Final 3 min: all four facing north. ENERGY STATUS: DIMINISHED — all.' },
  // Wave 4
  { wave: 4, releaseDay: 0, date: '2025-01-15', time: '02:44:19', location: 'SRC-01 / ??????-TW', observer: 'R-01', type: null, description: 'Source detector activated. Initial reading: coherence 34%. Fluctuating. M. says the readings are correct.' },
  { wave: 4, releaseDay: 1, date: '2025-01-16', time: '04:11:55', location: 'SHI-07 / TAIPEI-TW', observer: 'R-14', type: 'Type 1', description: 'Fugu sprint frequency doubled in 72 hours. Route patterns increasingly direct — fewer zigzags, longer stillness. Tender pauses now oriented exclusively toward the Source.' },
  { wave: 4, releaseDay: 2, date: '2025-01-18', time: '04:02:48', location: '03-17-58 / ??????-??', observer: '---', type: '-------', description: '%%SIGNAL ANOMALY. COORDINATES DO NOT RESOLVE. ENTRY FLAGGED.%%', isAnomaly: true },
  { wave: 4, releaseDay: 3, date: '2025-01-20', time: '01:55:44', location: 'SHI-ALL / TAIPEI-TW', observer: 'R-01', type: null, description: '14 specimens detected simultaneously across Shilin. All types. All moving toward same external point. Source detector: coherence 47%.' },
  { wave: 4, releaseDay: 4, date: '2025-01-23', time: '00:42:31', location: 'SRC-01 / ??????-TW', observer: 'R-01', type: null, description: 'Source coherence: 58%. Steady increase. Crystal responds to convergence — spikes +12-15%. M. suggests the relationship is bidirectional.' },
  { wave: 4, releaseDay: 5, date: '2025-01-27', time: '23:28:44', location: 'LOC: 03-17-58', observer: '???', type: null, description: '%%DATA CORRUPTION — TIMESTAMP MISMATCH — COORDINATES ECHO PREVIOUS ANOMALY — FLAGGED FOR REVIEW%%', isAnomaly: true },
  { wave: 4, releaseDay: 6, date: '2025-02-01', time: '04:22:07', location: 'SRC-01 / ??????-TW', observer: 'R-01', type: null, description: 'Crystal responding to ambient conditions without specimen proximity. M.: "It remembers." Coherence: 71%.' },
];

// ===== TERMINAL SYSTEM LINES =====
// Source of truth: terminal-content-map.xlsx, sheet "System Lines".
// {count} = visible entries, {next} = next drop label.
const TERMINAL_LINES = {
  header_title: 'INCOMING SIGHTING REPORTS — ALL SOURCES',
  header_status: 'SIGNAL: ACTIVE',
  boot_1: 'SIGHTING REPORT COLLECTOR v3.7.1',
  boot_2: '================================',
  boot_3: 'COLLECTING REPORTS FROM OPEN SOURCES...',
  boot_4: 'SOURCES CONNECTED',
  boot_5: 'LOADING REPORT DATABASE...',
  records_found: '{count} RECORDS FOUND',
  feed_start: '--- BEGIN LIVE FEED ---',
  live_waiting: '[ MONITORING... AWAITING NEW SIGNALS ]',
  live_incoming: '>> INCOMING TRANSMISSION <<',
  next_drop: '[ NEXT REPORT SYNC: {next} ]',
  no_next_drop: '[ MONITORING... AWAITING NEW SIGNALS ]',
  prompt: 'C:\\OBSERVATORY\\FEED>',
};

// ===== MAP DOTS =====
// Source of truth for positions/waves: map-dots.xlsx (observatory design folder).
// v12 wave progression: W1 = 7 dots (staggered), W2 = +5, W3 = +5, W4 = +3. Total 20.
const MAP_SIGHTINGS = [
  // Wave 1
  { id: 5, wave: 1, releaseDay: 0, date: '2024-09-13', time: '08:35:00', city: 'Mumbai', location: 'Crawford Market', left: '64.8%', top: '53.6%', description: 'Type 4 beside a row of stalled taxis. Horns stopped within 20 sec. Inflation approx 1.5x. Second sighting in two days — same specimen.' },
  { id: 1, wave: 1, releaseDay: 2, date: '2024-09-27', time: '21:30:00', city: 'Tokyo', location: 'Yanaka — shrine lane', left: '79.4%', top: '46.6%', description: 'Type 1 sprint along a shrine wall at first light. 50 sec pause at a cat asleep on a step. Did not wake it.' },
  { id: 22, wave: 1, releaseDay: 7, date: '2024-10-19', time: '02:20:00', city: 'Los Angeles', location: 'Manhattan Beach Pier', left: '23.5%', top: '47.4%', description: 'Type 3 swaying beside a street drummer at dusk. Tail knocked over a rack of rental bikes. Drummer kept the beat going. Last seen heading inland.' },
  { id: 6, wave: 1, releaseDay: 0, date: '2024-09-20', time: '16:40:00', city: 'London', location: 'Covent Garden', left: '48.9%', top: '40.3%', description: 'Type 2 joined a street performer\'s act uninvited. Arms raised, tongue out. Took the bow. Roughly 40 witnesses, all laughing.' },
  { id: 27, wave: 1, releaseDay: 0, date: '2024-09-07', time: '12:10:00', city: 'Los Angeles', location: 'Downtown — Flower Market', left: '25.3%', top: '45.9%', description: 'Type 1 crossed the flower market aisles in under 3 sec. 40 sec pause at a bucket of cut sunflowers. Gone before anyone looked up.' },
  { id: 2, wave: 1, releaseDay: 7, date: '2024-10-18', time: '06:15:00', city: 'Berlin', location: 'U-Bahn Alexanderplatz', left: '51.9%', top: '41.4%', description: 'Type 3 rhythmic anomaly. Three commuters displaced by tail. No injuries.' },
  { id: 23, wave: 1, releaseDay: 2, date: '2024-09-30', time: '18:20:00', city: 'Rome', location: 'Trevi Fountain', left: '51.9%', top: '44.7%', description: 'Type 2 theatrical display on the fountain steps. Tourists applauded. Specimen bowed — then performed it all again. Duration 1 min 50 sec.' },
  { id: 24, wave: 1, releaseDay: 3, date: '2024-10-06', time: '21:10:00', city: 'Madrid', location: 'Puerta del Sol', left: '48.1%', top: '45.5%', description: 'Type 4 near an argument at a café terrace. Inflation approx 1.5x volume. Argument dissolved into laughter within 10 sec.' },
  { id: 25, wave: 1, releaseDay: 5, date: '2024-10-13', time: '11:20:00', city: 'Beijing', location: 'Houhai lakeside', left: '74.3%', top: '44.9%', description: 'Type 2 enthusiastically cheering a row of evening square-dancers.' },
  { id: 26, wave: 1, releaseDay: 7, date: '2024-10-16', time: '23:30:00', city: 'Chicago', location: 'Navy Pier', left: '32%', top: '40%', description: 'Type 2 performing during a street festival. Crowd joined in. Took three bows, then left alone.' },
  { id: 4, wave: 1, releaseDay: 10, date: '2024-10-22', time: '09:15:00', city: 'New York', location: 'Lower East Side', left: '35.3%', top: '42.9%', description: 'Type 1 sprinting to protect a cat chased by a pitbull: raised spikes on his back and opened his mouth. Pitbull retreated' },
  { id: 3, wave: 1, releaseDay: 0, date: '2024-09-18', time: '16:30:00', city: 'Paris', location: 'Montmartre — Place du Tertre', left: '49.5%', top: '41.9%', description: 'Type 4 among the portrait painters at closing time. Two of them stopped arguing over a pitch. Inflation approx 2x' },
  { id: 0, wave: 1, releaseDay: 7, date: '2024-10-21', time: '11:40:00', city: 'Bangkok', location: 'Chinatown — Yaowarat Road', left: '70.8%', top: '55.4%', description: 'Type 4 at the edge of the evening food stalls. A queue dispute went quiet. Inflation approx 2x. Waddled off between the stalls.' },
  // Wave 2
  { id: 8, wave: 2, releaseDay: 7, date: '2024-11-07', time: '13:30:00', city: 'Taipei', location: 'Ximending', left: '75.4%', top: '51.6%', description: 'Fugu seen under the lanterns of a crowded pedestrian street. ENERGY STATUS: DIMINISHED — slower than baseline.', replacedByWave: 3 },
  { id: 9, wave: 2, releaseDay: 2, date: '2024-11-03', time: '03:20:00', city: 'São Paulo', location: 'Liberdade District', left: '38.8%', top: '70.4%', description: 'Fugu’s sprint 40% shorter than his September baseline. Energy depletion visible.' },
  { id: 7, wave: 2, releaseDay: 4, date: '2024-11-05', time: '22:40:00', city: 'Manila', location: 'Manila Bay — Baywalk', left: '75.6%', top: '56.5%', description: 'Muncha standing on the seawall for 25 min, facing the harbour lights. No inflation. Antennae low. Joggers ran around him. ENERGY STATUS: DIMINISHED.' },
  { id: 10, wave: 2, releaseDay: 0, date: '2024-10-30', time: '19:40:00', city: 'Istanbul', location: 'Grand Bazaar', left: '55.3%', top: '44.5%', description: 'Groovix joined a group of belly dancers… then stopped, panting, out of breath.' },
  { id: 11, wave: 2, releaseDay: 5, date: '2024-11-06', time: '08:05:00', city: 'Sapporo', location: 'Nijo Market', left: '79.8%', top: '43.1%', description: 'Mr Q squared up to a delivery van blocking the market lane, then sat down halfway through. Witnesses described him as "tired."' },
  // Wave 3
  { id: 21, wave: 3, releaseDay: 0, date: '2024-11-09', time: '09:20:00', city: 'Taipei', location: 'Multiple locations', left: '75.4%', top: '51.6%', description: 'REPEAT SIGHTINGS. Fugu reported here every night since November 7th. He has not left. ENERGY STATUS: DIMINISHED.' },
  { id: 12, wave: 3, releaseDay: 2, date: '2024-11-13', time: '17:05:00', city: 'Kagoshima', location: 'Sakurajima ferry pier', left: '77.4%', top: '48.6%', description: 'Groovix alone on the ferry pier, swaying without rhythm for 6 sec. Mr Q not with him. Faced south-west. A flash — gone.' },
  { id: 28, wave: 3, releaseDay: 1, date: '2024-11-11', time: '21:50:00', city: 'Laoag', location: 'Fishing pier', left: '75.2%', top: '54.8%', description: 'Muncha on the fishing pier at dawn, facing north across the strait for 40 min. Did not feed. ENERGY STATUS: DIMINISHED.' },
  { id: 14, wave: 3, releaseDay: 5, date: '2024-11-22', time: '18:15:00', city: 'Naha', location: 'Kokusai Street', left: '76.6%', top: '50.2%', description: 'Mr Q alone. Started his routine for a tour group, gave up halfway. No victory pose. Sat facing south-west for 20 min.' },
  { id: 16, wave: 3, releaseDay: 0, date: '2024-11-09', time: '14:10:00', city: 'Osaka', location: 'Dōtonbori', left: '78.5%', top: '47.1%', description: 'Groovix and Mr Q on an arcade roof at dusk. A flicker of light, then both gone. Last seen facing south-west.' },
  // Wave 4
  { id: 18, wave: 4, releaseDay: 0, date: '2025-01-15', time: '16:40:00', city: 'Hanoi', location: 'Old Quarter', left: '72.0%', top: '52.5%', description: 'Fugu, Groovix and Muncha observed moving in formation toward Taipei. No interaction with environment. First coordinated migration event.' },
  { id: 17, wave: 4, releaseDay: 4, date: '2025-01-23', time: '09:30:00', city: 'Hong Kong', location: 'Mong Kok', left: '73.8%', top: '52.0%', description: 'Fugu sprint lasted 0.8 sec — shortest on record. Specimen remained motionless for 4 min, oriented toward Taipei. ENERGY STATUS: CRITICAL.' },
];

// ===== SHILIN DETAIL MAP DOTS (zoom unlocks Wave 3) =====
const SHILIN_DOTS = [
  // Wave 3
  { id: 's1', wave: 3, releaseDay: 5, date: '2024-11-23', time: '15:40:00', location: 'Taipei Arena', left: '52.5%', top: '68.0%', description: 'Fugu, Muncha and Groovix together at the concert exit, under the floodlights. First time three are recorded together. Further north than any report so far.' },
  { id: 's3', wave: 3, releaseDay: 4, date: '2024-11-20', time: '11:30:00', location: 'Longshan Temple', left: '27.1%', top: '83.2%', description: 'Muncha between the food stalls at the temple gate for 15 min. Did not feed. No inflation. Left heading north.' },
  { id: 's4', wave: 3, releaseDay: 5, date: '2024-11-21', time: '02:10:00', location: 'Chiang Kai-shek Memorial Hall — Liberty Square', left: '37.1%', top: '84.2%', description: 'Groovix alone in the middle of the square at night, swaying slowly. First report of him in the city.' },
  { id: 's11', wave: 3, releaseDay: 6, date: '2024-11-26', time: '01:50:00', location: 'Shilin — Official Residence Gardens', left: '48.0%', top: '22.5%', description: 'Fugu paused at the rose beds. Duration 2 min 10 sec. No other activity recorded.' },
  { id: 's6', wave: 3, releaseDay: 4, date: '2024-11-19', time: '14:05:00', location: 'Taipei 101 — Tower Base', left: '59.6%', top: '86.4%', description: 'Fugu at the tower base, staring up at the lit façade for 5 min. No sprint. Walked away north.' },
  // Wave 4
  { id: 's0', wave: 4, releaseDay: 0, date: '2025-01-15', time: '14:20:00', location: 'Shilin Night Market — Main Gate', left: '39.6%', top: '24.6%', description: 'Primary convergence node. All four types documented. Highest frequency of multi-type co-occurrence events.' },
  { id: 's8', wave: 4, releaseDay: 1, date: '2025-01-16', time: '13:05:00', location: 'Taipei Expo Park', left: '47.2%', top: '41.8%', description: 'Muncha stationary for 22 min facing across the river, toward Shilin. No absorption activity. Ambient hum detected on audio.' },
  { id: 'source', wave: 4, releaseDay: 2, date: '????-??-??', time: '??:??:??', replacedByWave: 5, location: '[SOURCE LOCATION — COORDINATES WITHHELD]', left: '44.7%', top: '24.9%', description: 'Camera shakes. Timestamp anomaly. No visible specimen. Audio contains low, warm hum. Duration: longer than standard clip.', isSource: true },
  { id: 's9', wave: 4, releaseDay: 3, date: '2025-01-19', time: '19:00:00', location: 'Xiangshan Trail — Viewing Platform', left: '67.1%', top: '92.9%', description: 'All types on the viewing platform before dawn. Motionless. Every specimen oriented toward Shilin. Departed in unison.' },
  { id: 's10', wave: 4, releaseDay: 4, date: '2025-01-24', time: '15:10:00', location: 'National Palace Museum — Hillside', left: '51.4%', top: '13.7%', description: 'Specimens skirt the museum hillside after closing. None enter. Movement paths bend downhill toward the district — circling, not visiting.' },
  // Wave 5
  { id: 'source-revealed', wave: 5, releaseDay: 0, date: '2025-02-03', time: '03:00:00', location: 'SRC-01 — Aether Art Gallery — No. 72, Wenlin Rd, Shilin', left: '40.4%', top: '28.2%', description: 'Coordinates resolved. The signal was stationary all along. Street-level exhibition space. The door is open during gallery hours.', isSource: true },
];

// ===== JOURNAL PAGES (10 pages, waves 1–4) =====
// Source of truth: notepad-content-map.docx. One hand only — M. never
// writes in the journal. In-fiction dates are non-sequential by design.
const JOURNAL_PAGES = [
  // Wave 1
  { wave: 1, releaseDay: 0, page: 1, date: 'September 20th', text: 'A huge storm came over the city tonight. Lightning struck so close that the flash and the thunder arrived together, and the street light above the market went dark. Something shot through the place where the light had been — small, fast, low to the ground — and then stopped dead, as if listening. Then it was gone.<br><br>It didn’t look like anything I had seen before. I have started calling it a Kanaputz. I do not know why the word came to me. It surfaced and it stuck. I know I should be scared. Strangely, I am not. I am just eager to discover more. I searched when I got home. I am not the only one. Others are reporting things too. It all goes on the screens. Bought a micro-cassette recorder tonight. I want all of this documented in my own voice.', marginNote: null, contentType: 'text' },
  { wave: 1, releaseDay: 1, page: 2, date: 'September 21st', text: 'Another storm. You could feel the tension in the air. Suddenly it was like a fracture in the sky. A flash of light and he was there. This Kanaputz looked completely different. Taller, with a fat belly. He looked confused and lost. Suddenly his body started to slightly shake in rhythm, like if he was reacting to music. I hurried to get out of my apartment and observe him closer, but he was already gone.<br><br>If I tell anyone, they will think I have lost it. But I haven’t lost it. I’ve found something.', marginNote: null, contentType: 'text' },
  { wave: 1, releaseDay: 2, page: 3, date: 'September 30th', text: 'The reports keep coming in, and no two of them look alike. One sprints, then freezes in front of a flower, a sleeping cat, a dripping lantern. One performs for anyone who will watch. One dances without knowing it. One eats — I do not have a better word for what it does to an argument. Suddenly the tension is gone!<br><br>They look a bit awkward, but cute… in a strange way.<br><br>Recurring locations: always busy places, always emotional contexts', marginNote: 'Four different types of Kanaputz. At least four.', contentType: 'text' },
  { wave: 1, releaseDay: 7, page: 4, date: 'October 21st', text: '[black]Taxonomy formalized. Type 1: speed + sudden tenderness. Type 2: hyper performer. Type 3: involuntary rhythm, goofy dancer. Type 4: ingestion of tension, inflation/deflation.[/black]<br><br>Type 2 took a macho stance and tried to intimidate a street cat last week. Full choreography, in a lane barely wide enough for it. I have been calling him Mr Q. I am not writing down why.<br><br>That makes two of them with names. I have stopped correcting myself.', marginNote: null, contentType: 'text' },
  { wave: 1, releaseDay: 11, page: 5, date: 'October 27th', text: 'A photograph came in today. Color. Not a blurry shot from a B&W security camera. Someone stood a few steps from one of them, in daylight, and it let them.<br><br>Muncha, mid-meal, entirely unbothered. He is looking straight into the lens. Groovix would have danced for the camera. Muncha just keeps eating.<br><br>They are less shy than they were a month ago. They let people come close now. Some of them seem to enjoy it.<br><br>I am thrilled. I am trying to write that down like a scientist and failing.', marginNote: 'First color picture. Pinned it where I can see it from the chair.', contentType: 'text' },
  // Wave 2
  { wave: 2, releaseDay: 0, page: 6, date: 'November 1st', text: 'Groovix out of breath in Istanbul. Muncha in Bangkok, eight minutes at the hospital door, barely inflating — and nearly twice as long to deflate. [u]Something is costing them.[/u] They are dimmer afterward.<br><br>If they are absorbing something, [u]where does it go?[/u] And what happens when they run out?', marginNote: 'Muncha keeps eating whatever is in the air. It is not food.', contentType: 'text' },
  { wave: 2, releaseDay: 3, page: 7, date: 'November 4th', text: 'Spoke to M. about the energy pattern. She was not surprised. She said: Of course they are losing it. They carry what we cannot hold.<br><br>[later]M. does not think like a researcher. She perceives something I cannot measure. I am not sure I trust her methods. I am sure she sees something I do not.[/later]<br><br>(I recorded the call. She knows. She said the tape would not matter. I do not know what she meant by that.)', marginNote: 'Everyone who reports sightings now uses my four names. I never asked anyone to.', contentType: 'text' },
  // Wave 3
  { wave: 3, releaseDay: 4, page: 8, date: 'November 20th', text: 'Until the first days of November every sighting went its own way. Then they began to stop for lights, and to leave facing one direction. I drew an arrow for each of them. The arrows cross on Taipei. Fugu is already there. Muncha reached him two days ago. Groovix and Mr Q are still in Japan, worn out, facing the same way.<br><br>They do not travel. They jump: a flash, and they are somewhere else. Two weeks ago they crossed an ocean in a night. Now a few hundred kilometres seems to be all they can manage.<br><br>I have never set foot in Taipei. I am booking my flight for tomorrow.', marginNote: 'What is at that point? What are they going toward — or returning to?', contentType: 'text' },
  { wave: 3, releaseDay: 5, page: 9, date: 'November 25th', text: 'Four days in Taipei. Inside the city the arrows lean again, north. Last night I followed Fugu for three hours, the recorder running in my pocket. Short sprints, then stillness, each pause shorter than the last. He never looked back.<br><br>North of the river he turned into a lane. When I reached the corner he was gone. A flash, perhaps. Or I was simply too slow.<br><br>All I have is a direction: north, from the river. When I played the tape back I heard—', marginNote: 'He did not hesitate once. He knows the way.', contentType: 'text' },
  // Wave 4
  { wave: 4, releaseDay: 0, page: 10, date: 'January 15th', text: 'Called M. She will come to Taipei.<br><br>[later]M. arrived. We went to Shilin together. She did not need the map. She walked directly to the location. She said she could feel it from the train station. "Like a window left open in winter. You can feel where it is by the temperature change."[/later]<br><br>[later]I have installed a camera.[/later]', marginNote: 'M. didn’t hesitate. How long has she known? What else hasn’t she told me? 3:17 a.m. It lasted fifty-eight seconds. I keep writing these numbers.', contentType: 'text' },
  { wave: 4, releaseDay: 4, page: 11, date: 'February 2nd', text: 'I have been watching four of them gather at the site every night this week. They arrive from different directions. They stay near the centre — not touching it, not each other. Just present. Groovix sways. Fugu is still. Muncha sits. Mr Q stands with his arms down, which I have never seen before.<br><br>They stayed for twenty-two minutes. I do not know what happened. But they moved differently when they left.<br><br>I am going to write everything down. All of it. [u]In case someone needs to know.[/u]', marginNote: null, contentType: 'text' },
  // Wave 5
  { wave: 5, releaseDay: 0, page: 12, date: 'February 5th', text: 'M. brought an instrument when she came. She calls it a detector.<br><br>Tonight it has its own screen, on the stand by my desk. It is not precise yet: the numbers drift, and every night it recalibrates itself.<br><br>But it is pointing at something.', marginNote: null, contentType: 'text' },
];

// ===== PINBOARD ITEMS =====
// Source of truth: pinboard-content-map.xlsx ("text assets for observatory").
const PINBOARD_ITEMS = [
  // Wave 1
  { wave: 1, releaseDay: 0, type: 'postit', asset: 'postit-13.webp', text: 'Ask for the street camera footage. ALL of it.', color: '#f7dc6f', rotation: -2, position: { top: '2%', left: '2%' }, author: 'researcher' },
  { wave: 1, releaseDay: 0, type: 'postit', asset: 'postit-2.webp', text: '47 seconds in front of a flower. WHY?', color: '#f1948a', rotation: 3, position: { top: '48%', left: '32%' }, author: 'researcher' },
  { wave: 1, releaseDay: 0, type: 'postit', asset: 'postit-3.webp', text: 'Others are reporting things too. The same thing I saw?', color: '#82e0aa', rotation: 0, position: { top: '2%', left: '62%' }, author: 'researcher' },
  { wave: 1, releaseDay: 2, type: 'postit', asset: 'postit-4.webp', id: 'far-apart', text: 'Los Angeles, Mumbai, Paris, London… How do they get so far apart?', color: '#85c1e9', rotation: 1, position: { top: '55%', left: '82%' }, author: 'researcher' },
  { wave: 1, releaseDay: 10, type: 'sketch', image: 'fugu-sketch-1.webp', position: { top: '28%', left: '2%' }, rotation: 2, label: '', replacedByWave: 2 },
  // Wave 2
  { wave: 2, releaseDay: 0, type: 'sketch', image: 'fugu-sketch-2.webp', position: { top: '28%', left: '2%' }, rotation: 2, label: '' },
  // Wave 1
  { wave: 1, releaseDay: 5, type: 'sketch', image: 'MrQ-sketch-1.webp', position: { top: '16%', left: '35%' }, rotation: -3, label: '', replacedByDay: 7 },
  { wave: 1, releaseDay: 7, type: 'sketch', image: 'MrQ-sketch-2.webp', position: { top: '16%', left: '35%' }, rotation: -3, label: '' },
  { wave: 1, releaseDay: 10, type: 'sketch', image: 'groovix-sketch-1.webp', position: { top: '50%', left: '4%' }, rotation: -3, label: '' },
  { wave: 1, releaseDay: 9, type: 'sketch', image: 'muncha-sketch-2.webp', position: { top: '52%', left: '48%' }, rotation: 4, label: '' },
  // Street-camera prints (Wave 1) — each matches a terminal report / map dot in the same city
  { wave: 1, releaseDay: 9, type: 'photo', image: 'camera-02.webp', size: 'small', position: { top: '2%', left: '19%' }, rotation: -3, label: 'El Segundo — 02:43', caption: 'Street camera, two nights on. Groovix, in full.' },
  { wave: 1, releaseDay: 2, type: 'photo', image: 'camera-04.webp', size: 'small', position: { top: '3%', left: '85%' }, rotation: 2, label: 'Tokyo — 23:17', caption: 'Alley camera. Spines only — the fast one.' },
  { wave: 1, releaseDay: 7, type: 'photo', image: 'camera-06.webp', size: 'small', position: { top: '31%', left: '17%' }, rotation: 3, label: 'Near Los Angeles — 03:17', caption: 'Porch camera. Something tall, crossing the yard. Blurred.' },
  { wave: 1, releaseDay: 5, type: 'photo', image: 'camera-08.webp', size: 'small', position: { top: '30%', left: '84%' }, rotation: -2, label: 'Beijing — 14:26', caption: 'Lane camera. The loud one, walking in like he owns it.' },
  { wave: 1, releaseDay: 0, type: 'photo', image: 'camera-03.webp', size: 'small', position: { top: '57%', left: '63%' }, rotation: 2, label: 'Montmartre — 05:36', caption: 'Street camera. Something small, gone round the corner before it could be seen.' },
  { wave: 1, releaseDay: 7, type: 'photo', image: 'camera-05.webp', size: 'small', position: { top: '59%', left: '19%' }, rotation: -2, label: 'Bangkok — 06:00', caption: 'The big-mouthed one found the camera before it found him.' },
  // First colour pictures (Wave 1, second week) — PLACEHOLDER images until the real polaroids arrive
  { wave: 1, releaseDay: 11, type: 'photo', size: 'small', image: 'polaroid-muncha-bangkok.webp', position: { top: '60%', left: '71%' }, rotation: 3, label: 'Bangkok', caption: 'First colour picture. Muncha, mid-meal, in broad daylight.' },
  { wave: 1, releaseDay: 13, type: 'photo', size: 'small', image: 'polaroid-groovix-venice.jpg', position: { top: '18%', left: '59%' }, rotation: -2, label: 'Venice Beach', caption: 'Groovix, dancing on the boardwalk. People filming.' },
  { wave: 1, releaseDay: 13, type: 'photo', size: 'small', image: 'polaroid-mrq-chicago.jpg', position: { top: '2%', left: '46%' }, rotation: 2, label: 'Chicago', caption: 'Mr Q posing with tourists.' },
  { wave: 1, releaseDay: 13, type: 'photo', size: 'small', image: 'polaroid-fugu-newyork.webp', position: { top: '2%', left: '28%' }, rotation: -3, label: 'New York', caption: 'Fugu and a little girl with a flower. He stayed.' },
  // Wave 2
  { wave: 2, releaseDay: 1, type: 'postit', asset: 'postit-1.webp', text: 'What they take from us stays in them. They were not made for it.', color: '#f5b7b1', rotation: -2, position: { top: '14%', left: '18%' }, author: 'm' },
  { wave: 2, releaseDay: 4, type: 'postit', asset: 'postit-6.webp', text: 'They rest more and more… but never recover.', color: '#f5b7b1', rotation: 5, position: { top: '23.5%', left: '70.5%' }, author: 'm' },
  // Wave 1
  { wave: 1, releaseDay: 7, type: 'postit', asset: 'postit-28.webp', id: 'everywhere', text: 'The same four everywhere? Or are there more?', color: '#f7dc6f', rotation: 2, position: { top: '24%', left: '48%' }, author: 'researcher' },
  { wave: 1, releaseDay: 3, type: 'postit', asset: 'postit-7.webp', text: 'Is it EATING the arguments?', color: '#82e0aa', rotation: -2, position: { top: '28.5%', left: '25.5%' }, author: 'researcher' },
  { wave: 1, releaseDay: 3, type: 'postit', asset: 'postit-8.webp', text: 'Muncha?? Stop it. It needs a number, not a name.', color: '#82e0aa', rotation: -3, position: { top: '38%', left: '68%' }, author: 'researcher' },
  { wave: 1, releaseDay: 10, type: 'postit', asset: 'postit-25.webp', text: 'Did you see him puff up in front of the pitbull?? A blowfish with legs. Fugu.', color: '#f7dc6f', rotation: 2, position: { top: '3%', left: '73.5%' }, author: 'researcher' },
  // Wave 2
  { wave: 2, releaseDay: 1, type: 'postit', asset: 'postit-12.webp', text: 'M.’s notes arrive in my mailbox. No stamp. I pin them up. I don’t know why.', color: '#f7dc6f', rotation: 2, position: { top: '70%', left: '14%' }, author: 'researcher' },
  // Wave 3
  { wave: 3, releaseDay: 0, type: 'postit', asset: 'postit-22.webp', id: 'why-taipei', text: 'They all seem to move in ONE direction. Where are they going?', color: '#f7dc6f', rotation: 2, position: { top: '42%', left: '12%' }, author: 'researcher' },
  // Wave 2
  { wave: 2, releaseDay: 0, type: 'postit', asset: 'postit-9.webp', text: 'Energy output declining across ALL types. What is costing them?', color: '#f1948a', rotation: 4, position: { top: '63%', left: '38%' }, author: 'researcher' },
  { wave: 2, releaseDay: 6, type: 'postit', asset: 'postit-10.webp', text: 'Mr Q left without his victory pose. He NEVER skips the pose. Why?', color: '#f7dc6f', rotation: -3, position: { top: '2%', left: '40%' }, author: 'researcher' },
  { wave: 2, releaseDay: 2, type: 'photo', size: 'small', image: 'polaroid-groovix-istanbul.jpg', position: { top: '34%', left: '56%' }, rotation: -2, label: 'Istanbul', caption: 'Groovix against a carpet stall, catching his breath. Not dancing.' },
  { wave: 2, releaseDay: 7, type: 'postit', asset: 'postit-18.webp', id: 'light', text: 'A lantern. A billboard. A street light. They stop for LIGHT now. What are they looking for?', color: '#f7dc6f', rotation: 2, position: { top: '72%', left: '61%' }, author: 'researcher' },
  { wave: 2, releaseDay: 7, type: 'postit', asset: 'postit-14.webp', id: 'm-not-from-here', text: 'They cannot recharge here. Home is too far.', color: '#f5b7b1', rotation: -2, position: { top: '55%', left: '22%' }, author: 'm' },
  // Wave 4
  { wave: 4, releaseDay: 0, type: 'postit', asset: 'postit-19.webp', id: 'why-shilin', text: 'Every sighting clusters around Shilin. WHY SHILIN?', color: '#85c1e9', rotation: 1, position: { top: '74%', left: '80%' }, author: 'researcher' },
  // Wave 3
  { wave: 3, releaseDay: 1, type: 'diagram', position: { top: '2%', left: '82%' }, rotation: -1, title: 'DIRECTIONS SINCE NOVEMBER 4', description: 'One arrow per sighting since November 4th. They all cross at one place.' },
  { wave: 3, releaseDay: 2, type: 'postit', asset: 'postit-15.webp', id: 'm-source', text: 'The Source.', color: '#f5b7b1', rotation: 3, position: { top: '30%', left: '82%' }, author: 'm' },
  { wave: 3, releaseDay: 3, type: 'postit', asset: 'postit-24.webp', id: 'what-source', text: '“The Source.” Nothing else. What does she mean?', color: '#f7dc6f', rotation: -2, position: { top: '72%', left: '83%' }, author: 'researcher' },
  { wave: 3, releaseDay: 1, type: 'photo', size: 'small', image: 'polaroid-mrq-fukuoka.jpg', position: { top: '2%', left: '54%' }, rotation: 2, label: 'Fukuoka', caption: 'A dock worker’s snapshot. The flash where Mr Q was standing.' },
  { wave: 3, releaseDay: 6, type: 'photo', size: 'small', image: 'polaroid-fugu-taipei.jpg', position: { top: '70%', left: '74%' }, rotation: -2, label: 'Taipei', caption: 'Mine. The first one I took myself. He never turned round.' },
  { wave: 3, releaseDay: 6, type: 'postit', asset: 'postit-23.webp', id: 'fugu-direction', text: 'Fugu knows where he is going. I don’t.', color: '#85c1e9', rotation: -1, position: { top: '72%', left: '26%' }, author: 'researcher' },
  { wave: 3, releaseDay: 6, type: 'receipt', position: { top: '44%', left: '40%' }, rotation: -4, vendor: '7-ELEVEN #229 — TAIPEI', date: '2024-11-27', items: ['Battery pack ×1', 'Onigiri ×2'], total: 'NT$ 147', annotation: 'UV trace on this one. POSITIVE.' },
  // Wave 4
  { wave: 4, releaseDay: 0, type: 'postit', asset: 'postit-11.webp', id: 'feed-hint', text: 'the feed hides what the feed cannot say.', color: '#f1948a', rotation: -3, position: { top: '2%', left: '52%' }, author: 'researcher' },
  { wave: 4, releaseDay: 0, type: 'postit', asset: 'postit-16.webp', id: 'convergence-all', text: 'All observed specimens moving in the same direction. Every type. Every continent.', color: '#85c1e9', rotation: -2, position: { top: '68%', left: '28%' }, author: 'researcher' },
  { wave: 4, releaseDay: 2, type: 'photo', image: 'MrQ polaroid.webp', position: { top: '10%', left: '52%' }, rotation: 2, label: 'Shilin — 04:10', caption: 'He stood with his arms down.' },
  { wave: 4, releaseDay: 4, type: 'postit', asset: 'postit-5.webp', id: 'safety-valve', text: 'Three numbers. I keep writing them down.', color: '#f7dc6f', rotation: 3, position: { top: '44%', left: '64%' }, author: 'researcher' },
  // Wave 5
  { wave: 5, releaseDay: 0, type: 'postit', asset: 'postit-21.webp', text: 'I sat with them. Eleven minutes. It remembers. Look around you. They are closer than you think.', color: '#f5b7b1', rotation: -3, position: { top: '68%', left: '4%' }, author: 'm' },
];

// UV layer content: annotations from Wave 3.
// Safe-code hint ladder: W3 terminal anomaly (code is its timestamp — hard),
// W4 anomalies + "check the feed" UV note (medium), W5 UV note with the code (easy).
const PINBOARD_UV = [
  // Wave 3
  // Each note is a step ahead of the visible story (releaseDay = day of Wave 3)
  { type: 'note', text: 'Not ONE direction. Fugu faces north. The two in Japan face south-west. Two lines.', postitId: 'why-taipei', wave: 3, releaseDay: 0 },
  { type: 'note', text: 'They JUMP. A flash, no approach. See Fukuoka.', postitId: 'far-apart', wave: 3, releaseDay: 1 },
  { type: 'note', text: 'A source of LIGHT? They stop for every lamp they pass.', postitId: 'm-source', wave: 3, releaseDay: 2 },
  { type: 'note', text: 'Where the lines cross = her Source? Then it is in TAIPEI.', postitId: 'what-source', wave: 3, releaseDay: 3 },
  { type: 'note', text: 'Only FOUR. One of each. They jump from place to place.', postitId: 'everywhere', wave: 3, releaseDay: 5 },
  { type: 'note', text: 'North of the river. All four face it.', postitId: 'fugu-direction', wave: 3, releaseDay: 6 },
  // Wave 4
  { type: 'note', text: 'Source dot matches. Confirm with M.', postitId: 'convergence-all', wave: 4 },
  { type: 'note', text: 'check the terminal feed if you forgot it', postitId: 'feed-hint', wave: 4 },
  // Wave 3
  { type: 'note', text: 'M. knows more than she says.', postitId: 'm-not-from-here', wave: 3, releaseDay: 4 },
  // Wave 5
  { type: 'note', text: '03 – 17 – 58', postitId: 'safety-valve', wave: 5 },
  { type: 'note', text: 'Still reading? Good. What comes next is not on this board.', position: { top: '86%', left: '30%' }, rotation: 1, wave: 5 },
];

// ===== CASSETTE TAPES (v12 lineup — dictaphone logic) =====
// Source of truth: tapes-content-map.docx (tape tables + full recording scripts).
// A micro-cassette recorder is a dictaphone: dictated logs, recorded
// calls, and the one natively audible phenomenon (the hum). M.'s voice
// arrives in Wave 2 (T-03); only T-06 is locked behind the safe.
const CASSETTE_TAPES = [
  // Wave 1
  { id: 'T-01', wave: 1, releaseDay: 0, requiresSafe: false, label: 'T-01: Field Log 01', description: 'At his desk, the same night, an hour after the first sighting — his first words into a recorder he has just bought. Rain on the window, thunder moving off. Lightning right overhead, a street light dying, and something small moving through the dark — excitement he is embarrassed by: "The light went out. And something was moving where the light had been." He does not know what he saw. "I need to go back tomorrow."', audioUrl: null },
  { id: 'T-02', wave: 1, releaseDay: 5, requiresSafe: false, label: 'T-02: Field Log 02', description: 'At the desk, late. Reviewing notes aloud, formal at first — "Type 4 exhibits ingestion behavior" — then a pause. "Type 4 is not a type. He eats. ...Muncha. I am calling him Muncha." A laugh, somewhere near giving up. "This is not scientific. I no longer care after midnight." Then, softly, not really for the tape: "Goodnight, Muncha."', audioUrl: null },
  // Wave 2
  { id: 'T-03', wave: 2, releaseDay: 2, requiresSafe: false, label: 'T-03: The Call', description: 'A recorded phone call — he rings M. about the unstamped note in his mailbox: he cannot write back to a note. Her voice for the first time, thin and calm through the line. He describes the diminished readings. She is unsurprised: "Of course they are losing it. They carry what we cannot hold." He asks what that means. A silence long enough to hurt. Click. Then his voice alone: "She wasn\'t surprised. Why wasn\'t she surprised?"', audioUrl: null },
  // Wave 3
  { id: 'T-04', wave: 3, releaseDay: 2, requiresSafe: false, label: 'T-04: Vectors', description: 'Dictated at the desk, papers shuffling. "Every sighting for two weeks. Every kind, every city, same direction." A note came from M. today — two words, nothing else. He hesitates before saying them: "She wrote... the Source. I don\'t know what it is. I intend to find out."', audioUrl: null },
  // Wave 4
  { id: 'T-05', wave: 4, releaseDay: 0, requiresSafe: false, label: 'T-05: The Site', description: 'At the Shilin location, with M. present. Almost no narration — night insects, distant market, and underneath, a low warm hum the recorder half-catches. A whispered exchange: "Do you feel that?" — "It feels you." Long silence. Then the hum stops, and the night insects are suddenly loud. "...It\'s gone."', audioUrl: null },
  // Wave 5
  { id: 'T-06', wave: 5, releaseDay: 0, requiresSafe: true, label: 'T-06: The Interview', description: 'The formal sit-down. M. in full for the first time: "Groovix does not dance because he wants to. The rhythm is in him." Inter-dimensional visitors. Joy fragments. "The crystal is the door. Or what\'s left of it." "They need the Source the way we need air." Then: "When people gather with the right intention—" Mid-word, the tape cuts. Bulk erasure. When it resumes, quieter: "Let\'s leave that part out."', audioUrl: null },
];

// ===== SAFE DOSSIER =====
// The dossier is stored encrypted; the safe combination is the key, so it
// can only be read by entering the right numbers. Readable source:
// safe-dossier.json in 'text assets for observatory' (NOT in this repo).
// Regenerate with: node tools/encrypt-dossier.mjs <safe-dossier.json> <code>
// >>> SAFE_DOSSIER_ENC (generated by tools/encrypt-dossier.mjs — do not edit)
const SAFE_DOSSIER_ENC = {
  iterations: 2000000,
  salt: 'Cq7NHyAnMkRLENGTuQNoBg==',
  iv: 'hNNngyHp71FTqM63',
  data: 'f3PYTm5Y46Rr7AzK2w1rPNthIY3e9j9jnXoOU8FDAoili3TsjSZpnDmm+Ua66ioi0aI2HdDzyxJNKoog+7aSVb/sKXDT7mHBPeekiKHowtAE6GZhcpsxqEIhIqpB/3B6urpByOKXZZtYilOcn+K+bf0UKoF/8fzPOnH4mhHCQFPy1ru3SO1t33iEcYUi6Be2kdFrV8CjIw901BFPZi6EXSdn3oeAqAmdEF1AQoo/fyqAXAJKDh/Wa7vQjDRLrPLBYR7NelVtDPjXu7s2pgyOR0YkX8SaqyXjwUpFwtwGxOoc8pYHc5pd8LBCJCCV08k/WuVH9gC5kdSs4UFfY0M9fshMNqPiC3IyFB7XCvz4lnoTd+ef12uWcV3S0yIxCxY5ZG67R+3NvT7g4Zh9IkkJDmb+tDlH6DjdyZLI8olYp27KO/GPiDZYFzEbn9oaLXf9/TRkJzk/kY8MnpwbEF0tsP4IPDb2YLk5nSkheBFZo9E8ErphOO9MiSXnIrEdrCvvcfftDd/rkTvtKSGDxz/wPuuRPT6PcH/2ujQUt4AfIciG2NxMhVVY9Tn/BoZ4KhTE1qDiyJoHXU/BZ0b43juNAJZQS+7Rs4OX+ziOLMQxN61rIm4w73YXbosgXL8s2tfu/G4U9ZVC75vsoWH66fHpNSNm9hLx+XH/T4kT7/2197rZhWHFLmGXKyK2sBpPx+z+ATLOUZR/vTBkriZXaNpfIdFZCQrswurwvH7iJ5OZcYjL3KEnlrTWieMNUtKgxNs0EitEIXHmtnjtFqRjlOsL7JNIUTVt6Yo4206RX+EkkO1OxwmqCN3KTcgsbvm0Bu4yB40883SWhO7xkL7ZAmNVTtlJZ40fPWmFcdOT0JH9MVq2w58xfaA1NCQqhi7kj3QotqbhVry+YS26uXdJ81ov9SZJz5lMQDmQowmQob006cA4xO/lVwWEOQ1eFdFjAsfxrrDJ0dT+0rjPMmIDtBxmDAoTZIbEj/k1ES+nNlrfC2VxG98SFtJ5Z4rh3ojd55jcqrONIAz69Xo69XKNNmRkz5/+/NwCKxEesFI5of1GrCXl3LiyoFl1x6tOHkfyb/StSlo5V+1MAOEal4EdMvOGvNY/ziEXhO+9mLZABTi+LWGzFh9AnUMqCZcniV86/B6+mIx4UZJ7uV+uytKh7kBEqGxT0Y5FJIZzhnh1dUf/9SEZ86QRYsHN5YB9c8n0VdE1ca2YCNla19pWLjVOzkPlcr5fYM43sYV/dv8KYkUdWj2Cjxr4M1UVH4InvwUA6AYuX0z3jzLD2ejMjAfLl4wK/frXP2uD5oG50Hh1SLQMRmrNskJLPbqCyVbwcExErdT6vmYtLaOz9cnO/ZKy3F89CuQv3ZZPdE+fZ/tEzKd5aC3E71Yd/A3gtC5Lc+65bN/msiEpSYRuqSPbqFZ/hbA4LLetPy8oQLVgoDmLSXicexwzvD3EQPyzNJ94ZSIExT1g/KCKYMBWKyLbV0OR5M6rwL2up4YfCRP/lLfrhT2TQ6eUiHJ1FlmLBZjRBuCsn6lbq5Mw7jDsVzC5kGEhQ7OS6XtKYmAjNOXXgOA4+qRH+Nd2leb3AQ0IGaaV7yLKxbXvkQHDds29dMN9jr5u2tfZWh7fcGPlbsAVWmDu8S7tRkA/HhiFh+l+do34ddM2rncmnws0eiyYf4At2UmQvEG5oJp4IE7690ZtjO39vYCVALjFpy6yCbmqO0mEoA4aAv1algngAuMBVjF2IkBwhQvj93d0Cq74zxjiTRPWDN10/58R2TiYXuIhBPmI7/bTlwG2zrRFHeG/Bi5wRx8GBZCor1u2MGa8pnm8ZOT4jKLxf8sHItG2DIuM6skBABszVdX8Gh2re0J92tb99Dm3EyMp6klUfXsynO5aW9sHklSSuyiulveBp9vcKDf84dU1VhZ+VQyH6Fph294a/wN7rF8XHL3zQy8kvkg8R7g0TVSEGBqM6dnNaMKpXWDr/xDaZDs8L9f8qP7uQPJTnCpDzPJwkBDQu6ELP2RWOclMOI+Qhj5ZzI2rhNvb95RKLu8jw42dC9Oj+SaT2l4pOL8NdQq3RJUqksl2ea1EV9uNLlW1QT9DLMrcgng0Zla7yj8tcd15zf3UjeTccSX4zgVHjw6Xm3Pol5gLGUTLUU1KeoyxaUxFDcGrOxGXy8ndoPw4+3rNO6hHB1epfVyLov539RX1GZAhYCP9z1qOK8R20RjzgHrkwxrcWRSrnIV6sYfWAcAc8BrR4+LhVScElKqLzrnhe6W7IZ3/Oh7KzpR+nnD9jue6u1aq5bnWcp9aAiZ+8vyWuGWbM2l43XabyeGbrIvr9BkZxyNOMclUJSYORqZXlT3fVSfORHjJyx0pwPVys3cx19z6ccnC/KGq7v92kI5v02WEdgIh72vbFbh3i2DI20uentTByPxy1QpOgbRMFqI8BBevdLMDKY2U8iFlEGuhVIWfVeWyVB2TPHhYv1zKImH35E68MS98RSMwBAUARJCoLyx1CHoDT8Tj5JBgxOFfRO5ThrKKmCgo+NkEcBT9uCj5Kub8VeDqh9RQpGpZSjIgSkmMXVSr6r9YEnshFEVpj2MWcCIsqmwD82swGQcB+h0Wl6LaY99qRX2g81cikExcgrR6WeU/7YgIq6LvQXZZ6nauJPo2ysni5x+5sNnS060smM15DsXcn/SLLnEO84Fn6uAH/zjkm5xfJcNsBmOYrCDr6CVevhnBSQ7BsuSi/BfX8qpu57rQXYVQOcsy0NV0goTAIV3M6oO4dCW6zn1PB+xa3PSWNy0ORTMSLoqKxQ2HJE/qNYw4GyEOhcCtzPDmvIHbK8tSIHr7TD+7vVTW6oIxJDUOHmd5kNtetd434TcroJB0wDyi2jItgvN6Uga7z6kkaC9ymtkx0hCcOrGh4KsrJ2FNOgCoGE9wMjvKXM6FJ4/k1ET6vLvRfiJIO4zQe7NbIzMTH1AE/LYCk/diGSVG+fqDKUnoRSpOQfha53sPv3NVKlk9BBcw+w20OHZE7deQOT4OpwwluyCul5wS/vIM1qfXario/hfX4Muczvs7ipc40TSWH6VQmyUcZ/w0ppCnevn/bYl215hTGW1Kz2OYJ2bGnj0WWnteFHy/s9gjuq1t38oXH109g9gbGphx468u0ki+tOs4h/cbeDD6XSB+uG96e3Q4tf2J7XCCjpXSGYwBu04shyaOZp/N4zRiM9GWT4FDk7Bt0JOkxiHuqdQYXSjRBy6RVrIYo41j52VLuGbIRqpXhRtrhiZshFVfTUNQgPx5h3FsFwzIqIVPhTLi4xbg9HKjJuXF7h6j88NEMU+V3tH5mCUFrO8cHDVbk7+AXFS5+StDAENw9b0C8oJbifZ/HSNHJeLZ4ExS+JQdvFr1/k5pLqPNNVjZOLPZYQneqZYKOmCE0sEIEIVgO5O3Kp9v3EFymsl6TcOV2wlvuu5jPMnD+PPyPN7jEfYhqABtVPdOXG3g4namCQ/p2JR51At/zcjPt0LdIrbPbMNnmmefQQJoeoVesWcp08ssfOuoEahFCGm/noDSQE7N5Wybhw5wQq84drgmgG3+KuZXPkyYQxAsaUqjxL/sl9ejmFZhrt/wkmJqL9p7fHZKfsw8GGKOzhzvJY3IAq4lklp10ONIjNS7XVee+lpTk6XsyN2Kmc0JzC+5pym3mrCYnf5C16EMTaPMYUY9hv/QNcSDVdBkL92IF54xGN6SWPOnfRItq6d+BmuedhTuWrv5RiAmt9hOz0Y31z+F69kuQkZ9KqzClPEuzXrLjroDmbx68k7kiWfWExxfhUZGYzKsw/3wKWkpUVtwDzfTNgA5IIrGefpOVu/SFVhsqW/tFb8CMHibA+MzyZvW3T4LCw/EnBSZQUzxkyK2ZlRKuY0gRZNoFcrndUZaANF76RGWQ4apSQK489VgzjIeqYKxdv3L3xqZDMujE3Vj4XFVRVamy2a9B7SfLSNI+6hAkYJwHBzn5Z/99Ubdvnw1Ci3n4oaQ6CNqt1ib2SGJ30/6fuSe5TyyOgV7xUoXQNNo1e0WJiChgdvQ4m/Z7+bSG/UY5CsG+dHOAEo+zdtkKt9n0nJ7zfaeuTWaXlK397htCh+G6iW7Es3vPJ4FuXPnnjsYqBqMmi+1ZVtFwgIbgS2kVIKO4y1R/aMBBeCrE+m+W3OWZ+IBQKCWtA4knzZICWJ8BiPOoISojpi4XbC7DR8NO9Hy+eL4J64QJNbhmNdP8FWbaLDurrXCyvfipeJ17PBSaYHmLjTLBUjjlv2/ElrdL1QoKsnYQMEfSozIFs224NjeYx6db0mY8uVElxAeX8z5mO6jKVexNihjsfCojf6dgjD9ccI04lM3KDkB1PpoNPuEzZyemQ3pQ4dzWjB3z4NBDDcCGR6apgLLBh2kXo17LgYkNXB5DuF0h9HwtYBkEt2gq83VKXBmRpHk/RdX0Nmy4SAahCG7IH9wKqKLFMIvP5dtvVnwck02ucP5Ulif3d5IhmDN9f9VHQ9ZohPP4qJCy+nZcQ6J/VGR9GF+MYwTJCZwCWFA8LjrDnMkKTZCUX/Im31gI3kGhfAw8pdVlxm+pGUUI8rN71H9aKrDoWNQdL9gYGMQ2ZXxrWxTr2lXbsA5KB2UmQ4sZ+CcUwkCoATxWQFJEWZvvMFq5kl4ZLQV05KOlnK/cOMg0emV3TaJZ6nU73tEg9ttCYTItuc6VmiCbg+guHvn0ERMyt+CzsBgqs/PGDomjZVDjRSRq1W78RJBn8KAiXJ/aqqXrHaOxUVkLvEWY4Ng6M8+7v65RrzURayPqrMAmoLZF4OkQkAV/iVkaL9++VPOrH7A93vA7yIATqiZk3CmAKKu+HBGTHo+emzZ5RzS7qkzFJg7RHGkHdQTcKleIJCXUQ+y0qYAuuTkUem1Ey6Ivvso7a1Y4e664F/fqyxj58xMrJmB2Pw2/6N2/ystIlAOJuyBH4zEj5+ZCraqYwVQ2TLjmdJZbkH3SG4EnOVYeuDj/wHjx2WdVQrzPcHG7D0TR74lFVGi2LR8DtodtcgLTQMdHviJg4qliw/JMfWkUIDJgcSmX4C8ygoFH/83bKE+66erXmzQhZUj01S3zZPBHi9N35cTwPez8Fct8A5MINsUXR9VjjNciajoQ5W4dkCzTWSN47RPqxYEiEoZZVBeBkwaDjXKTC60kKUJ7ac1t+xIIwCkPOZ1q/u2HA2CPF5ZIfXl/FXffq5SezVeCWPNtw9a68NfnOd7ZRmXcUEBmcAJQaK1cmUWjR++DsO0PoldQ+RCZZJK1aZ8fHHEXVLF2ZYzdcfHJV67IoXIQHUFfNu51L1NIOabg/8Blxn2uXdQU1+UPaUPTJAJJ922wCZ3Gxc+F3kullkQUWuFe/v/2NzQ3n9GtxQylkbuXK+thBTWt7RL5Fzuuk6zPsmLgor2D4/FLYpHKeM5wlyoK36v28WlfixH8l91Y+r4ADidA6Wccklk7PEyq728VjXchLAWjuIKllr/lszrcDGpar+Ax6rjHQxH+GRowMgkF1gl1Ftud6VkFiyRPr61KRrUJxM7tp24tLwi/6+OLI9E4xEy+jqWdTivyuJnHi76IeH00ovy8Z6ejmQy0ZI/xzOgqP1psgfbMxZoxCbwPDnIeSBTm/lBIUbkFNHMBMVIVHHbKVwpKZB1uyLZ0EF6WUE0AUjRSwv/2jGgn6zpy6hWjhVQ3suhP4ckubxBKbGZsNI/xbAhX3OA27zP6HDF7n/4eZBy25pdL27ABI+YBSqHau9pXKrOpfk5/RCpSgvHC4/ge48z2VYN3M9Y3yjTe8CDWsrs7j78vXdGUGbQJM2KbG5ZS+raumiiueIsZP3jX0Prtv3z1xoKXb3d/f/rRJ0hvkDvw5q5WueJns4nnjh4dv7f+S3KRzZhTvmYs0rwZ5+7z3hqfy5lYUQXSF0KCIQw8ZL7/O/MVNKF7LJcozN72Pj9uafNCBqbqCHeosARi5ogEcBeOgdoOup1kQAtf5hp3HULJ0An44qWl5kvrQOFEuGZM18RcA8Xq5OsiRzVK7bYIjlsN6HtEgWzu8edovqErnnhbgaMJuaYQKlzt4moQYtthAjIY2BaTmAc6bqg1amrdZFuKQ/h2qYc18GnYsQIunJxfJRmcnUZsEhyYGhJAA1zyssZnNi8nzzakXLiWxHaa3ahxMiUMXxxEQmbcpSCmJzLUEIXcZsSGtHJnXnojj9EJaYtxOrAjjEui0iCfCMPnaxlLhcBjFFvF7WWS1iXCWUeVxKemxH28scHTzfyoU1p17P+yFkuaz9ZsKAytOR73T+v8vEu/i+pdP+O1cxyqiw1YrmXwrYd58N72Vl/8Yc6Cj42gckc/W/XKTHso/OwTX+vKvezyVYyje5KPvpCzs5AGE+g5+7qp8ohJrFX1c/a98TDnU6QnHPZFLFYSL9ZOmY8/NWVtP4Bg3tyQdA7vkQiEQx0BdRQR8o+TDUKdFnVNc839OA7tg3TzBtZJ2+hTCienAgKdieLg+iDvXH+Mhf2AcwR1AE2KFixmgdgtHl+vhUU5pOmao0zD/s8zgebzhusEgKvqSU0Wh8ahwcMOTfYBkCM+3KgukHIqvcnZOSoYiKcfCDJ0qughVebbGDaTUG6dS2T7i13jcqEzL/+CatMARf5gLczOoKNMU9xQ7wpuqrwXItm4PgKNrHKs8F3P4jzgxFFblgl/q57P7oZWLK3EitbLDZTqjtgnZPA9OFunnKAfqntcXYPecCc50jTo/lwcTfiS8i+UEJb6DKGgWaE4335LRW5w3fuREhnNtfQLu75VrjLduf8cA6FQ+LHgAWfy9SQJQUrRVEmR2s85nNY1agsKLugfhBURp5vqt50QHiUzRGzYJbPqak0lGFHE3wV8MscuZy/CgDaoRkUlMbs3IKAXmntVKsumGSs204SCaRzS7YYMA0A5M8qxFjosGHi8Lrg1Gje38hajU/qKuv7kZQVSLJpduQd2f67HBKG8LAyI2ooewC2lq3XjC6+HY3zANDhHgBBUKySfkaX3riUPRTqAkLmh1SBIxpB71TXx6RUC1E87XgUpHuvg/jtQX3mx22RzT3086dqb7nctOThRA0O3OSV+q1Pf1f1OsHOF0Nm0Z5W/IPVVGBbhNAEeqkiDYF0oG69oqY9eXUce7qWPmq5rw7nYHj2nIjf7PtkXYM71xZJKvaQZMgb2qqvvAmoRqdsKQpRceKCGiPukAkMvcDyjFpJMAE95U8D5uppP4LxwOen4E3OrJkJIuE4ee2+MXduRBtl2Dd/IklprApdRD0rlukNo/jOUkYp9rLQWJ30GtObZIspwU8VUeju054sxIs9Bg6zPZpsqyJ5xwPdej1PDKswZXYicI1nnpMl9C+ze2ecv7wsvWVoQgQev9gGah1xUh0DOMSIdvDjORNukESOU/YFAbAhPer+nYncl2+yQ+01WKJbU7V2gOEC9eGDNFPbIhjYBGPYhRy7a1JTtc1WSsGagyhL/WnEY+tz5qkFKYyOo6lh9yz7ceSqeKyCjJVJYtIYSj6j7ka5hEcl0/IHI+mXmTno5FmrOPLeL05ehAJzABVZ310hGMnUQ89f8kYG2JGvjwxto9A10FQKazbmRjel5BvnftD3DD3PMnBfliiGE6iEF9XnuaAZNMVDuy08QLvvGj1jBDYJx41KDRFzszOpwm+ttsJ2WTeOMYQyb23tlq/D4kB+3MfIfaPlVIwZgKfh4mv/xfVMll+vvYRkxJu1ecxj90UzUasFRpoC/LVp'
};
// <<< SAFE_DOSSIER_ENC

// What the safe holds if it is opened before Wave 3 (not secret).
const SAFE_TEASER = {
  title: 'DOSSIER — IN PREPARATION',
  text: 'An empty folder, and one slip of paper in his handwriting:\n\n"You are early. So am I.\nNothing in here yet that I would put my name to.\nCome back when the pattern holds."'
};

// ===== SOURCE MONITOR (Wave 5) =====
// `pre` = installation footage (Wave 5 drop, before gallery opening day);
// `live` = live crystal feed (from gallery opening day — WaveSystem.isGalleryLive()).
const SOURCE_MONITOR = {
  pre: { coherence: 73, status: 'ACTIVE — CALIBRATING', feed: 'Crystal installation in progress. Coherence baseline establishing. Specimens orienting toward the Source.', readings: ['CRYSTAL STATE: RESPONSIVE', 'AMBIENT FREQ: 432.7 Hz', 'CONVERGENCE EVENTS: 7 (last 48h)', 'SPECIMEN PROXIMITY: DETECTED', 'MEMBRANE STABILITY: 67%'] },
  live: { coherence: 61, status: 'LIVE — GALLERY FEED', inputs: [{ label: 'INPUT A', name: 'WORLD TENSION', arrow: '▼', value: 'HIGH', note: 'global mood, aggregated' }, { label: 'INPUT B', name: 'SHARED CALM', arrow: '▲', value: 1204, unit: 'minutes today', note: 'gallery floor + remote stations' }], action: 'ADD ONE MINUTE OF SHARED CALM', feed: 'Physical convergence confirmed. Crystal luminescence visible without instruments. Live feed: Shilin gallery floor.', readings: ['CRYSTAL STATE: RESPONSIVE', 'AMBIENT FREQ: 528.0 Hz', 'CONVERGENCE EVENTS: CONTINUOUS', 'SPECIMEN COUNT: EXCEEDS SENSOR RANGE', 'NOTE: The Source remembers.'] }
};

// ===== CREATURE PROFILES =====
const PROFILES = [
  { name: 'Fugu', type: 'Type 1', classification: 'Hyper-alert Sprinter', firstSighting: 'September 3, 2024', height: '22cm (variable)', behavior: 'Explosive speed, then sudden tender stillness at beauty.', dangerLevel: 'Minimal', notes: 'First to move. First to feel.' },
  { name: 'Mr Q', type: 'Type 2', classification: 'Explosive Cheerleader', firstSighting: 'September 10, 2024', height: '20cm', behavior: 'Theatrical fake intimidation. Everything is a performance.', dangerLevel: 'Minimal', notes: 'Believes he is terrifying. Has never terrified anyone.' },
  { name: 'Groovix', type: 'Type 3', classification: 'Clumsy Dancing Giant', firstSighting: 'October 25, 2024', height: '18cm (tallest)', behavior: 'Involuntary rhythm. Tail causes accidental destruction.', dangerLevel: 'Moderate — structural damage', notes: 'Never decides to dance. Movement happens to him.' },
  { name: 'Muncha', type: 'Type 4', classification: 'Anxiety Eater', firstSighting: 'September 12, 2024', height: '16cm', behavior: 'Devours emotional heaviness. Inflates, deflates. Mouth is 70% of body.', dangerLevel: 'None', notes: 'Pure enthusiasm, zero restraint.' }
];

// ===== POST-IT IMAGE ASSETS =====
const POSTIT_IMAGES = [
  'postit-1.webp', 'postit-2.webp', 'postit-3.webp', 'postit-4.webp',
  'postit-5.webp', 'postit-6.webp', 'postit-7.webp', 'postit-8.webp',
  'postit-9.webp', 'postit-10.webp', 'postit-11.webp', 'postit-12.webp',
  'postit-13.webp', 'postit-14.webp', 'postit-15.webp', 'postit-16.webp',
  'postit-17.webp', 'postit-18.webp', 'postit-19.webp', 'postit-20.webp',
  'postit-21.webp', 'postit-22.webp', 'postit-23.webp', 'postit-24.webp',
  'postit-25.webp', 'postit-26.webp', 'postit-27.webp', 'postit-28.webp'
];
