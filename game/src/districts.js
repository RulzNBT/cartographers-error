// districts.js — the atlas itself: 48 districts of the fictional imperial
// capital, each with its own cartographic character (palette, water, rail,
// landmark set, street-name pool), and 16 uniquely named survey sheets per
// district: 768 sheets in all. Names are original to this game.

export const DISTRICT_COUNT = 48;
export const SCENES_PER_DISTRICT = 16;
export const SCENE_COUNT = DISTRICT_COUNT * SCENES_PER_DISTRICT; // 768

// Twelve cartographic archetypes; each district is one archetype in one of
// four inks, so the atlas reads as one survey drawn by many hands.
const ARCHETYPES = [
  { kind: 'harbour', water: 'harbour', rail: 0.4, glyph: 'anchor',
    landmarks: ['Lighthouse', 'Customs House', 'Tide Gauge', 'Harbour Office', 'Sail Loft', 'Fog Bell', 'Dry Dock', 'Signal Mast', 'Fish Market'],
    streets: ['Quay', 'Ballast', 'Tidewater', 'Anchor', 'Customs', 'Lantern', 'Netmaker', 'Harbourmaster', 'Salt', 'Gull'] },
  { kind: 'rail', water: 'river', rail: 1, glyph: 'signal',
    landmarks: ['Grand Station', 'Signal Box', 'Turntable', 'Coal Stage', 'Goods Shed', 'Water Tower', 'Engine House', 'Level Crossing', 'Parcel Office'],
    streets: ['Siding', 'Buffer', 'Shunter', 'Cinder', 'Platform', 'Timetable', 'Viadoct', 'Junction', 'Footplate', 'Lamp Room'] },
  { kind: 'market', water: 'canal', rail: 0.3, glyph: 'stall',
    landmarks: ['Corn Exchange', 'Cloth Hall', 'Spice Weighhouse', 'Bell Tower', 'Guildhall', 'Auction Ring', 'Tea Warehouse', 'Money Changers', 'Market Cross'],
    streets: ['Huckster', 'Tally', 'Saffron', 'Counter', 'Ledger', 'Awning', 'Bargain', 'Weights', 'Crier', 'Stallholder'] },
  { kind: 'fortress', water: 'river', rail: 0.2, glyph: 'tower',
    landmarks: ['Citadel', 'Powder Magazine', 'Barracks', 'Gatehouse', 'Arsenal', 'Watch Tower', 'Moat Bridge', 'Parade Ground', 'Sally Port'],
    streets: ['Rampart', 'Bastion', 'Sentry', 'Drill', 'Cannon', 'Glacis', 'Portcullis', 'Garrison', 'Muster', 'Redoubt'] },
  { kind: 'canal', water: 'canal', rail: 0.3, glyph: 'lock',
    landmarks: ['Top Lock', 'Lock Keeper Cottage', 'Aqueduct', 'Towpath Bridge', 'Basin Office', 'Stop Gate', 'Weir House', 'Boat Yard', 'Stanking Planks'],
    streets: ['Towpath', 'Lockgate', 'Bargee', 'Pound', 'Mitre', 'Culvert', 'Windlass', 'Mooring', 'Feeder', 'Leat'] },
  { kind: 'observatory', water: 'none', rail: 0.2, glyph: 'dome',
    landmarks: ['Great Dome', 'Meridian House', 'Clock Tower', 'Star Atlas Room', 'Transit Pier', 'Chronometer Vault', 'Heliostat', 'Library of Tables', 'Zenith Tube'],
    streets: ['Meridian', 'Parallax', 'Ephemeris', 'Solstice', 'Zenith', 'Azimuth', 'Sidereal', 'Transit', 'Ecliptic', 'Nocturne'] },
  { kind: 'mine', water: 'river', rail: 0.8, glyph: 'shaft',
    landmarks: ['Main Shaft', 'Winding House', 'Assay Office', 'Ore Dressing Floor', 'Lamp Cabin', 'Powder Store', 'Ventilation Fan', 'Tally Board', 'Incline Plane'],
    streets: ['Pithead', 'Seam', 'Davy', 'Spoil', 'Adit', 'Winze', 'Brattice', 'Cage', 'Hewer', 'Gob'] },
  { kind: 'garden', water: 'canal', rail: 0.1, glyph: 'fountain',
    landmarks: ['Glasshouse', 'Bandstand', 'Maze Gate', 'Fountain Court', 'Orangery', 'Aviary', 'Rose Pergola', 'Boat House', 'Sun Dial'],
    streets: ['Laburnum', 'Topiary', 'Gravel', 'Hedge', 'Arbor', 'Parterre', 'Linden', 'Fernery', 'Grotto', 'Terrace'] },
  { kind: 'university', water: 'river', rail: 0.3, glyph: 'spire',
    landmarks: ['Great Library', 'Examination Hall', 'Chapel Spire', 'Anatomy Theatre', 'Botanic Gate', 'Senior Common Room', 'Bell Stair', 'Muniment Room', 'Observatory Annex'],
    streets: ['Scholar', 'Quadrangle', 'Porter', 'Fellow', 'Inkwell', 'Parchment', 'Lecture', 'Cloister', 'Matriculation', 'Vellum'] },
  { kind: 'mill', water: 'river', rail: 0.7, glyph: 'wheel',
    landmarks: ['High Mill', 'Mill Pond', 'Sluice House', 'Granary', 'Fulling Stocks', 'Wheel Pit', 'Miller Cottage', 'Leat Bridge', 'Dye Works'],
    streets: ['Millrace', 'Hopper', 'Sack', 'Flour', 'Turbine', 'Bypass', 'Stone Dresser', 'Chute', 'Weir', 'Tailrace'] },
  { kind: 'theatre', water: 'canal', rail: 0.4, glyph: 'mask',
    landmarks: ['Imperial Theatre', 'Scene Dock', 'Green Room', 'Box Office', 'Fly Tower', 'Costume Store', 'Orchestra Pit', 'Stage Door', 'Promenade'],
    streets: ['Footlight', 'Curtain', 'Playbill', 'Interval', 'Gallery', 'Prompt', 'Encore', 'Marquee', 'Rehearsal', 'Balcony'] },
  { kind: 'archive', water: 'none', rail: 0.2, glyph: 'seal',
    landmarks: ['Imperial Archive', 'Map Vault', 'Seal Office', 'Registry Hall', 'Binding Room', 'Index Tower', 'Charter Chest Room', 'Reading Room', 'Strong Room'],
    streets: ['Folio', 'Index', 'Wax Seal', 'Docket', 'Endorsement', 'Cartulary', 'Rubric', 'Shelfmark', 'Collation', 'Vigil'] },
];

// Four inks per archetype: parchment, blueprint, sepia, verdigris survey.
const INKS = [
  { name: 'Parchment', paper: '#efe3c2', paperEdge: '#e2d0a4', ink: '#3a2c1c', road: '#fbf6e3', roadCase: '#8a6f45',
    water: '#7fb2c9', waterDeep: '#5d93b4', rail: '#4a3a28', contour: '#8a5a2a', park: '#a9c08a',
    zones: ['#e8d5a8', '#dfc294', '#d9b98a', '#e6cf9f', '#d3ac7c', '#ecd9ae'], accent: '#a63d2a', gold: '#c9930a',
    roofs: ['#b98a5e', '#a9714b', '#c49a6b', '#8f6b4a', '#7d7a52', '#a85f4d'] },
  { name: 'Blueprint', paper: '#dfe9ef', paperEdge: '#c3d5e0', ink: '#1d3550', road: '#ffffff', roadCase: '#5b7d99',
    water: '#8fc3dd', waterDeep: '#6aa6c6', rail: '#24425f', contour: '#40637f', park: '#b5d0a8',
    zones: ['#cfdde8', '#bcd0df', '#c9d8e4', '#b3c8da', '#d6e2ec', '#c2d4e2'], accent: '#b23a2e', gold: '#b8860b',
    roofs: ['#7d97ad', '#5f7f9c', '#93a9bc', '#4e6d8c', '#6b8a7a', '#a85f4d'] },
  { name: 'Sepia', paper: '#e9dcc4', paperEdge: '#d8c39c', ink: '#43301e', road: '#f7edd6', roadCase: '#97754c',
    water: '#93b8b0', waterDeep: '#729a90', rail: '#513b26', contour: '#7d5226', park: '#b3bd8b',
    zones: ['#e2cda3', '#d8bd8e', '#cfb183', '#e6d3ab', '#c9a878', '#e9d8b4'], accent: '#96422c', gold: '#c08a00',
    roofs: ['#b08a5f', '#9c7248', '#bd9868', '#86643f', '#7a7350', '#9c5a44'] },
  { name: 'Verdigris', paper: '#e3ecdc', paperEdge: '#c2d4b4', ink: '#24402e', road: '#fbf8e8', roadCase: '#6d8a5e',
    water: '#6fb3a8', waterDeep: '#4c9384', rail: '#2c4a34', contour: '#5d7a3a', park: '#9fc48a',
    zones: ['#d8e4c4', '#c9d9ae', '#bcd0a0', '#e2ebc9', '#aec894', '#d2e0b8'], accent: '#a63d2a', gold: '#b8860b',
    roofs: ['#8aa06a', '#6d8a52', '#9db07e', '#5d7a48', '#a9714b', '#7d7a52'] },
];

const DISTRICT_NAMES = [
  ['Saltmarsh Harbour', 'where the tide keeps the ledger'],
  ['Cinder Junction', 'every line in the empire ends here'],
  ['The Spice Weighhouse', 'saffron by the grain, lies by the pound'],
  ['Bastion Row', 'the wall that never sleeps'],
  ['Mitre Lock', 'sixteen gates, one honest keeper'],
  ['Meridian Hill', 'the empire measures itself from here'],
  ['Pithead Terrace', 'coal dust on every windowsill'],
  ['The Glasshouse Gardens', 'summer, kept under glass'],
  ['Quadrangle Quarter', 'ink, vellum, and quiet bells'],
  ['High Mill Reach', 'the river does the heavy lifting'],
  ['Footlight Promenade', 'applause is a kind of weather'],
  ['The Map Vault', 'every true sheet ends here'],
  ['Lantern Quay', 'a light for every returning hull'],
  ['Buffer End', 'the last stop before the marshes'],
  ['Awning Market', 'bargains struck before breakfast'],
  ['Glacis Field', 'open ground, watched ground'],
  ['Towpath Basin', 'barges rest, gossip travels'],
  ['Zenith Court', 'astronomers argue in whispers'],
  ['Adit Row', 'the hill is hollow and humming'],
  ['Topiary Walk', 'hedges trimmed to heraldry'],
  ['Cloister Lane', 'porters know every shortcut'],
  ['Millrace Hollow', 'white water, white flour'],
  ['Playbill Arcade', 'tonight, and every night'],
  ['Folio Street', 'the index is the territory'],
  ['Gullmarket Strand', 'fish, rope, and strong opinions'],
  ['Shunter Yard', 'wagons sorted by lantern light'],
  ['Tally Court', 'every counter has two sides'],
  ['Sally Port', 'the gate nobody watches twice'],
  ['Windlass Reach', 'one turn, one foot of water'],
  ['Parallax Steps', 'the stars shift if you climb'],
  ['Spoil Heap Common', 'black hills, green after rain'],
  ['Fernery Vale', 'shade engineered to the inch'],
  ['Inkwell Court', 'examinations begin at dawn'],
  ['Tailrace Bend', 'the mill gives the river back'],
  ['Encore Row', 'the crowd always asks once more'],
  ['Seal Office Yard', 'wax, ribbon, and finality'],
  ['Tide Gauge Steps', 'the harbour reads itself aloud'],
  ['Viadoct Arches', 'trains pass over the washing lines'],
  ['Saffron Court', 'the air itself is seasoned'],
  ['Portcullis Green', 'the gate comes down at dusk'],
  ['Feeder Channel', 'clear water, borrowed briefly'],
  ['Nocturne Terrace', 'telescopes outnumber chimneys'],
  ['Lamp Cabin Row', 'every window lit before the shift'],
  ['Arboretum Gate', 'trees planted by emperors, pruned by clerks'],
  ['Vellum Arcade', 'degrees sold by the yard'],
  ['Granary Wharf', 'wheat arrives, flour departs'],
  ['Marquee Corner', 'your name here, if you pay'],
  ['Rubric Close', 'red ink means somebody erred'],
];

export const DISTRICTS = DISTRICT_NAMES.map(([name, epithet], i) => {
  const archetype = ARCHETYPES[i % ARCHETYPES.length];
  const ink = INKS[Math.floor(i / ARCHETYPES.length) % INKS.length];
  return {
    index: i, name, epithet,
    kind: archetype.kind, water: archetype.water, rail: archetype.rail,
    glyph: archetype.glyph, landmarks: archetype.landmarks,
    streets: archetype.streets, ink,
  };
});

const SHEET_EPITHETS = [
  'First Survey', 'Revision in Red', 'The Quiet Alteration', 'Sheet of Small Hours',
  'Checked Twice', 'The Night Copy', 'Marginalia', 'A Question of Bridges',
  'The Understudy Sheet', 'Proof Before Sealing', 'The Cartographer Smiles',
  'Ink Still Wet', 'The Second Opinion', 'Fair Copy, Foul Play',
  'The Examiner Arrives', 'Sealed Tomorrow',
];

// 768 unique sheet names: district + sheet epithet (unique per district).
export function sceneName(districtIndex, sceneIndex) {
  return `${DISTRICTS[districtIndex].name} — ${SHEET_EPITHETS[sceneIndex]}`;
}

export function sceneIndexOf(districtIndex, sceneIndex) {
  return districtIndex * SCENES_PER_DISTRICT + sceneIndex;
}

// Difference ramp: 14 on the first sheet rising to 26 on the last,
// average exactly 20, total exactly 15,360 across the atlas.
// count(i) + count(767 - i) = 40 for every i, so the sum is 384 * 40.
export function differenceCount(globalIndex) {
  return 14 + Math.round((12 * globalIndex) / (SCENE_COUNT - 1));
}

export const TOTAL_DIFFERENCES = 15360;
