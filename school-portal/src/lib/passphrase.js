const A = ['Velvet', 'Golden', 'Quiet', 'Brave', 'Gentle', 'Bright', 'Swift', 'Amber', 'Silver', 'Happy', 'Lucky', 'Clever', 'Sunny', 'Misty', 'Royal', 'Noble', 'Cosmic', 'Crimson', 'Coral', 'Mellow', 'Rapid', 'Steady', 'Daring', 'Lively'];
const B = ['Moth', 'River', 'Falcon', 'Lantern', 'Meadow', 'Pepper', 'Comet', 'Harbor', 'Maple', 'Orchid', 'Panda', 'Cactus', 'Beacon', 'Willow', 'Tiger', 'Pebble', 'Zebra', 'Sparrow', 'Anchor', 'Thunder', 'Bamboo', 'Marble', 'Dolphin', 'Ember'];
const C = ['Arcade', 'Garden', 'Rocket', 'Kitchen', 'Station', 'Market', 'Island', 'Voyage', 'Window', 'Bridge', 'Castle', 'Orchard', 'Canyon', 'Harvest', 'Journal', 'Compass', 'Festival', 'Library', 'Summit', 'Village', 'Carnival', 'Lagoon', 'Tunnel', 'Theatre'];

const pick = (list) => list[crypto.getRandomValues(new Uint32Array(1))[0] % list.length];

// Easy to read out loud, long enough to be strong: Velvet-Moth-Arcade-9
export const generatePassphrase = () => `${pick(A)}-${pick(B)}-${pick(C)}-${1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 99)}`;

const COMMON = new Set(['12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwerty123', 'qwertyuiop', '11111111', '00000000', 'iloveyou', 'admin123', 'welcome1', 'welcome123', 'letmein1', 'abcd1234', '1q2w3e4r', 'school123', 'student123', 'teacher123', 'abc12345', 'passw0rd']);
export const isCommon = (v) => COMMON.has(v.toLowerCase());
