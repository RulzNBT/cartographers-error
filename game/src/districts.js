// districts.js — the atlas itself: 36 districts of the fictional imperial
// capital, each with its own cartographic character (palette, water, rail,
// landmark set, street-name pool), and 16 uniquely named survey sheets per
// district: 576 sheets in all. Names are original to this game.

export const DISTRICT_COUNT = 36;
export const SCENES_PER_DISTRICT = 16;
export const SCENE_COUNT = DISTRICT_COUNT * SCENES_PER_DISTRICT; // 576

// Twelve cartographic archetypes; each district is one archetype in one of
// three inks, so the atlas reads as one survey drawn by many hands.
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

// Three inks per archetype: parchment, blueprint, sepia survey.
const INKS = [
  { name: 'Parchment', paper: '#efe3c2', paperEdge: '#e2d0a4', ink: '#3a2c1c', road: '#fbf6e3', roadCase: '#8a6f45',
    water: '#7fb2c9', waterDeep: '#5d93b4', rail: '#4a3a28', contour: '#b08a54', park: '#a9c08a',
    zones: ['#e8d5a8', '#dfc294', '#d9b98a', '#e6cf9f', '#d3ac7c', '#ecd9ae'], accent: '#a63d2a', gold: '#c9930a' },
  { name: 'Blueprint', paper: '#dfe9ef', paperEdge: '#c3d5e0', ink: '#1d3550', road: '#ffffff', roadCase: '#5b7d99',
    water: '#8fc3dd', waterDeep: '#6aa6c6', rail: '#24425f', contour: '#7d9db5', park: '#b5d0a8',
    zones: ['#cfdde8', '#bcd0df', '#c9d8e4', '#b3c8da', '#d6e2ec', '#c2d4e2'], accent: '#b23a2e', gold: '#b8860b' },
  { name: 'Sepia', paper: '#e9dcc4', paperEdge: '#d8c39c', ink: '#43301e', road: '#f7edd6', roadCase: '#97754c',
    water: '#93b8b0', waterDeep: '#729a90', rail: '#513b26', contour: '#ac8557', park: '#b3bd8b',
    zones: ['#e2cda3', '#d8bd8e', '#cfb183', '#e6d3ab', '#c9a878', '#e9d8b4'], accent: '#96422c', gold: '#c08a00' },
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

// 576 unique sheet names: district + sheet epithet (unique per district).
export function sceneName(districtIndex, sceneIndex) {
  return `${DISTRICTS[districtIndex].name} — ${SHEET_EPITHETS[sceneIndex]}`;
}

export function sceneIndexOf(districtIndex, sceneIndex) {
  return districtIndex * SCENES_PER_DISTRICT + sceneIndex;
}

// Difference ramp: 14 on the first sheet rising to 26 on the last,
// average exactly 20, total exactly 11,520 across the atlas.
// count(i) + count(575 - i) = 40 for every i, so the sum is 288 * 40.
export function differenceCount(globalIndex) {
  return 14 + Math.round((12 * globalIndex) / (SCENE_COUNT - 1));
}

export const TOTAL_DIFFERENCES = 11520;
