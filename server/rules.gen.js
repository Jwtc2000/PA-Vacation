// Made by `npm run rules` from src/net/rules.ts. Do not edit: change the source it names and run that again.
import { GOODS, LOOKS, STANDS, TABLES, THINGS, UNITS, cleanHome } from "./market.js";
// src/core/region.ts
const UW = {
	id: "uw",
	name: "campus",
	data: "data/",
	uw: true,
	spawn: [
		-300,
		222,
		Math.PI / 2
	],
	title: [-161, 464],
	photoA: [-256, 1280],
	peak: [42367.9, 89023],
	sea: (x, z) => z > 3600 && x < -1700,
	zone: [],
	center: [-4, 224],
	webp: true
};
const PA = {
	id: "pa",
	name: "Port Angeles",
	data: "data-pa/",
	uw: false,
	spawn: [
		-52,
		-165,
		2.62
	],
	title: [-120, -60],
	photoA: [0, 0],
	peak: [-2481, 13691.8],
	sea: () => true,
	seaNear: () => true,
	realSea: true,
	farWoods: true,
	streams: true,
	zone: [
		[-3604, 2347],
		[-3571, -2876],
		[3420, -2837],
		[3394, 2386]
	],
	center: [-100, -60],
	webp: false,
	roadRoutes: true,
	oneWayLanes: true,
	parked: [
		[
			-80.3,
			-164.7,
			1.02
		],
		[
			-78.7,
			-167.2,
			1.02
		],
		[
			-77.2,
			-169.8,
			1.02
		],
		[
			-75.6,
			-172.3,
			1.02
		],
		[
			-74,
			-174.9,
			1.02,
			1,
			null,
			"taxi",
			0
		],
		[
			-84.4,
			-160.4,
			-.56,
			1,
			null,
			"rentaltruck",
			0
		]
	],
	live: {
		lat: 48.1181,
		lon: -123.4307,
		tz: "America/Los_Angeles",
		station: "KCLM"
	},
	stops: [
		{
			x: -52,
			z: -165,
			n: "Gateway Transit Center"
		},
		{
			x: 128,
			z: -217,
			n: "City Pier"
		},
		{
			x: -214,
			z: -63,
			n: "Conrad Dyar Fountain Park"
		},
		{
			x: -150,
			z: 198,
			n: "Veterans Memorial Park"
		},
		{
			x: 253,
			z: 51,
			n: "Haynes Viewpoint"
		},
		{
			x: -554,
			z: -441,
			n: "Valley Creek Estuary Park"
		},
		{
			x: 950,
			z: 202,
			n: "9/11 Memorial Waterfront Park"
		}
	],
	timetable: true
};
const EDMONDS = {
	id: "edmonds",
	name: "Edmonds",
	data: "data-edmonds/",
	uw: false,
	spawn: [
		59.6,
		85.4,
		-1.968
	],
	title: [-70, 20],
	orbit: [
		230,
		62,
		14,
		1.1
	],
	photoA: [0, 0],
	peak: [-55805, 4661.3],
	sea: () => true,
	seaNear: () => true,
	realSea: true,
	zone: [
		[-764, 1046],
		[-779, -843],
		[1279, -859],
		[1294, 1030]
	],
	center: [250, 100],
	webp: false,
	roadRoutes: true,
	live: {
		lat: 47.8129,
		lon: -122.3846,
		tz: "America/Los_Angeles",
		station: "KPAE"
	},
	stops: [
		{
			x: 59.6,
			z: 85.4,
			n: "Ferry terminal"
		},
		{
			x: 540,
			z: 208,
			n: "Centennial Plaza"
		},
		{
			x: -272,
			z: 338,
			n: "Fishing pier"
		}
	]
};
const all = {
	uw: UW,
	pa: PA,
	edmonds: EDMONDS
};
const REGIONS = [PA, EDMONDS];
const pageRegion = (search) => {
	const id = new URLSearchParams(search).get("region");
	return REGIONS.find((r) => r.id === id) ?? all["edmonds"];
};
const REGION = pageRegion("?region=pa");
// src/regions/police.ts
const policeOf = (uw) => uw ? {
	who: "Security",
	car: "campus patrol car",
	top: "Supreme Chief of Campus Justice",
	mine: "This campus is mine. MINE."
} : {
	who: "The PAPD",
	car: "PAPD patrol car",
	top: "Supreme Chief of Port Angeles Police",
	mine: "This town is mine. MINE."
};
const POLICE = policeOf(REGION.uw);
// src/game/econ.data.ts
const START_MONEY = 60;
const LEVELS = [
	0,
	100,
	250,
	450,
	700,
	1e3,
	1400,
	1900,
	2500,
	3200,
	4e3,
	5e3,
	6200,
	7600,
	9200,
	11e3,
	13e3,
	15500,
	18500,
	22e3
];
const XP$2 = {
	place: [25, 0],
	duck: [15, 0],
	trick: [10, 1],
	race: [60, 15],
	raceWin: [150, 40],
	chessWin: [120, 30],
	chessDraw: [40, 10],
	chessLoss: [20, 5],
	mogWin: [100, 25],
	mogLoss: [20, 5],
	gubby: [300, 60],
	husk: [250, 0],
	bob: [300, 0],
	jerimiah: [400, 0],
	rainier: [400, 80],
	pilchuck: [500, 100],
	costco: [350, 70],
	wsu: [600, 150],
	ode: [350, 80],
	job: [80, 25],
	help: [40, 10]
};
const PAY$2 = {
	raceWin: [80, 25],
	race: [20, 5],
	chessWin: [30, 8],
	mogWin: [50, 15],
	gubby: [250, 60],
	husk: [150, 0],
	bob: [200, 0],
	jerimiah: [300, 0],
	rainier: [400, 90],
	pilchuck: [400, 90],
	costco: [200, 50],
	wsu: [600, 150],
	ode: [250, 60],
	help: [25, 10]
};
POLICE.top;
const JOBS$2 = [
	{
		id: "burger",
		n: "Burger cook",
		place: "Rick's Drive-Thru",
		lvl: 1,
		base: 30,
		pay: 4,
		good: 24,
		tip: 40,
		at: [-564.2, -144.4],
		shop: [
			-562.5,
			-141,
			9.2,
			-1
		]
	},
	{
		id: "pizza",
		n: "Pizza cook",
		place: "Pagliacheese Pizza",
		lvl: 2,
		base: 40,
		pay: 6,
		good: 18,
		tip: 55,
		at: [-564.7, -82.5],
		shop: [
			-563,
			-78.9,
			9.6,
			-1
		]
	},
	{
		id: "qa",
		n: "Video game playtester",
		place: "Bungle Games QA Lab",
		lvl: 3,
		base: 18,
		pay: 3,
		good: 11,
		tip: 30,
		at: [-580.5, 40.8],
		shop: [
			-582.2,
			44.1,
			9.1,
			1
		]
	},
	{
		id: "line",
		n: "Professional line stander",
		place: "Queue Pros Inc.",
		lvl: 4,
		base: 22,
		pay: 2,
		good: 16,
		tip: 35,
		at: [-561.3, -403.5],
		shop: [
			-559.6,
			-400,
			9.4,
			-1
		]
	},
	{
		id: "goose",
		n: "Goose negotiator",
		place: "Honk & Partners Mediation",
		lvl: 5,
		base: 26,
		pay: 4,
		good: 10,
		tip: 45,
		at: [-559.9, -483.7],
		shop: [
			-558.2,
			-480.3,
			9.1,
			-1
		]
	},
	{
		id: "mascot",
		n: "Mascot stunt double",
		place: "Dubs Stunt Department",
		lvl: 6,
		base: 30,
		pay: 1.5,
		good: 35,
		tip: 55,
		at: [-560.8, -446.9],
		shop: [
			-559.1,
			-443.5,
			9.2,
			-1
		]
	},
	{
		id: "parking",
		n: "Parking enforcement",
		place: "Campus Parking Fines Division",
		lvl: 7,
		base: 34,
		pay: 5,
		good: 11,
		tip: 60,
		at: [-575.2, -588.2],
		shop: [
			-576.9,
			-583.9,
			11.1,
			1
		]
	},
	{
		id: "dentist",
		n: "Dentist for a Colossal Giant",
		place: "Titan Smiles Dental",
		lvl: 8,
		base: 40,
		pay: 4,
		good: 18,
		tip: 75,
		at: [-576.9, -694.2],
		shop: [
			-578.6,
			-690.8,
			9.3,
			1
		]
	},
	{
		id: "space",
		n: "Pizza delivery to space",
		place: "Pagliacheese Orbital",
		lvl: 9,
		base: 50,
		pay: 4,
		good: 18,
		tip: 100,
		at: [-561.1, -726],
		shop: [
			-559.4,
			-723.5,
			7.5,
			-1
		]
	}
];
const RESPRAY = 60;
const SHOP = [
	{
		id: "horn-duck",
		n: "Rubber duck horn",
		kind: "scooter",
		price: 25,
		lvl: 1,
		note: "Your Lemon scooter quacks"
	},
	{
		id: "paint-purple",
		n: REGION.uw ? "Purple scooter paint" : "Sockeye scooter paint",
		kind: "scooter",
		price: 40,
		lvl: 1,
		note: REGION.uw ? "Any Lemon you ride turns purple" : "Any Lemon you ride turns salmon pink"
	},
	{
		id: "foam-finger",
		n: REGION.uw ? "Giant foam finger" : "Giant foam crab claw",
		kind: "silly",
		price: 15,
		lvl: 1,
		note: "Worn on your right hand"
	},
	{
		id: "speed-1",
		n: "Lemon tune-up: speed I",
		kind: "scooter",
		price: 120,
		lvl: 2,
		note: "+8% top speed"
	},
	{
		id: "trail-sparks",
		n: "Spark trail",
		kind: "scooter",
		price: 90,
		lvl: 2,
		note: "Sparks off the back wheel"
	},
	{
		id: "hoodie-gold",
		n: REGION.uw ? "Gold hoodie" : "Harbor hoodie",
		kind: "outfit",
		price: 60,
		lvl: 2,
		note: REGION.uw ? "Hood down, front pocket" : "Hood down, front pocket, salmon pink cords"
	},
	{
		id: "boost-1",
		n: "Lemon boost I",
		kind: "scooter",
		price: 200,
		lvl: 3,
		note: "Drift boosts hit harder"
	},
	{
		id: "pet-crow",
		n: "Pet crow",
		kind: "pet",
		price: 150,
		lvl: 3,
		note: "Follows you and steals fries"
	},
	{
		id: "drift-1",
		n: "Lemon drift grip I",
		kind: "scooter",
		price: 180,
		lvl: 4,
		note: "Hold tighter drifts"
	},
	{
		id: "hat-duck",
		n: REGION.uw ? "Duck hat" : "Crab hat",
		kind: "silly",
		price: 45,
		lvl: 4,
		note: REGION.uw ? "A duck. On your head." : "A crab. On your head."
	},
	{
		id: "car-hatch",
		n: "Hondo Civet hatchback (used)",
		kind: "car",
		price: 2400,
		lvl: 5,
		car: ["hatch", 5]
	},
	{
		id: "speed-2",
		n: "Lemon tune-up: speed II",
		kind: "scooter",
		price: 450,
		lvl: 6,
		note: "+16% top speed"
	},
	...REGION.uw ? [] : [{
		id: "pet-cat",
		n: "Tabby cat",
		kind: "pet",
		price: 150,
		lvl: 1,
		note: "Follows you when she feels like it"
	}, {
		id: "pet-dog",
		n: "Trail dog",
		kind: "pet",
		price: 300,
		lvl: 2,
		note: "Follows you and learns tricks"
	}],
	{
		id: "pet-corgi",
		n: REGION.uw ? "Corgi" : "Beagle",
		kind: "pet",
		price: 600,
		lvl: 6,
		note: "Follows you and learns tricks"
	},
	{
		id: "trail-rainbow",
		n: "Rainbow trail",
		kind: "scooter",
		price: 300,
		lvl: 7,
		note: "Six stripes behind your scooter"
	},
	{
		id: "car-wagon",
		n: "Subaroo Outbeck",
		kind: "car",
		price: 6500,
		lvl: 8,
		car: ["wagon", 6]
	},
	{
		id: "suit-husky",
		n: "Husky mascot suit",
		kind: "outfit",
		price: 800,
		lvl: 9,
		note: "You are the mascot now"
	},
	{
		id: "car-sport",
		n: "Teslo Modal 3",
		kind: "car",
		price: 18e3,
		lvl: 12,
		car: ["sedan2", 1]
	},
	{
		id: "car-horn",
		n: "Fanfare car horn",
		kind: "tune",
		price: 90,
		lvl: 5,
		note: "For every car you own"
	},
	{
		id: "car-tires",
		n: "Sticky tires",
		kind: "tune",
		price: 500,
		lvl: 6,
		note: "Your cars turn harder"
	},
	{
		id: "car-engine",
		n: "Bigger motor",
		kind: "tune",
		price: 900,
		lvl: 7,
		note: REGION.uw ? "Your cars: +20% top speed" : "Your cars: 20% more power, for hills and for getting going"
	},
	{
		id: "car-hydro",
		n: "Hydraulics",
		kind: "tune",
		price: 1200,
		lvl: 9,
		note: "The backflip key makes your cars hop"
	},
	{
		id: "car-couch",
		n: REGION.uw ? "Motorized couch" : "Hot tub on wheels",
		kind: "car",
		price: 5e3,
		lvl: 10,
		car: ["couch", 0],
		note: REGION.uw ? "Seats three. Steers like one." : "Seats three. The stove is still lit"
	},
	{
		id: "car-hotdog",
		n: REGION.uw ? "Hot dog car" : "Salmon car",
		kind: "car",
		price: 12e3,
		lvl: 13,
		car: ["hotdog", 0],
		note: REGION.uw ? "Mustard included" : "Always drives upstream"
	},
	{
		id: "car-uwfm",
		n: REGION.uw ? "UWFM 5" : "Strait Eight",
		kind: "car",
		price: 0,
		lvl: 0,
		car: ["uwfm", 0],
		note: "Hold sprint for more. Hold the handbrake in a corner, let go for a boost. Walls are roads",
		secret: true
	},
	{
		id: "car-swan",
		n: REGION.uw ? "Swan boat with wheels" : "Geoduck on wheels",
		kind: "car",
		price: 15e3,
		lvl: 15,
		car: ["swan", 0],
		note: REGION.uw ? "Never touched water" : "You say it gooey-duck"
	}
];
const UNLOCKS = [];
const MISSIONS = {
	husk: {
		lvl: 1,
		n: "Husk's ball"
	},
	bob: {
		lvl: 2,
		n: "Help Bob recruit"
	},
	jer: {
		lvl: 3,
		n: "Jerimiah, locked out"
	},
	ave: {
		lvl: 1,
		n: "Time trial: The Ave Sprint"
	},
	stevens: {
		lvl: 2,
		n: "Time trial: Stevens Way"
	},
	uvillage: {
		lvl: 4,
		n: "Time trial: U Village Dash"
	},
	stadium: {
		lvl: 6,
		n: "Time trial: Husky Stadium Run"
	}
};
for (const k in MISSIONS) if (MISSIONS[k].lvl > 1) UNLOCKS.push(MISSIONS[k]);
for (const j of JOBS$2) UNLOCKS.push({
	lvl: j.lvl,
	n: `Job: ${j.n} at ${j.place}`
});
const levelOf = (xp) => {
	let l = 1;
	while (l < LEVELS.length && xp >= LEVELS[l]) l++;
	return l;
};
// src/core/ctx.ts
const G = {};
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
// src/pa/brands.ts
const OURS = {
	transit: "Clam Transit",
	dealer: "Strait Deal Auto",
	shop: "Strait Mart",
	insta: "Instaclam",
	music: "Shantify",
	cab: "Cab-ezon"
};
const SHOPS = {
	"Geoduck Pizza": {
		n: "Gooey Duck Pizza",
		c: "#b23a2a",
		f: "chunky",
		e: "duck"
	},
	"Fogbank Espresso": {
		n: "Fog Lifts at Noon",
		c: "#3d5a66",
		f: "plain",
		e: "cup"
	},
	"Ridge Fish & Chips": {
		n: "Plaice Holder",
		c: "#1d5c8a",
		f: "park",
		e: "fish"
	},
	"Fogbank Fitness": {
		n: "Mussel Memory Gym",
		c: "#7a2230",
		f: "round",
		e: "weight"
	},
	"Osprey Books": {
		n: "Damp Pages Books",
		c: "#2c6a4c",
		f: "plain",
		e: "book"
	},
	"Harbor Tavern": {
		n: "The Salty Bollard",
		c: "#143a48",
		f: "park",
		e: "anchor"
	},
	"Elk Taproom": {
		n: "Sasquatch & Sons",
		c: "#6a4423",
		f: "park",
		e: "foot"
	},
	"Drizzle Transmission": {
		n: "Shifty Transmission",
		c: "#44474d",
		f: "round",
		e: "gear"
	},
	"Fogbank Bikes": {
		n: "Spokes in the Rain",
		c: "#a8481a",
		f: "chunky",
		e: "wheel"
	},
	"Hemlock Bakery": {
		n: "Rain or Rye Bakery",
		c: "#8a4b1c",
		f: "park",
		e: "loaf"
	},
	"Otter Travel": {
		n: "Anywhere Sunny Travel",
		c: "#b5661a",
		f: "chunky",
		e: "sun"
	},
	"Fogbank Tattoo": {
		n: "Permanent Drizzle",
		c: "#2c2f33",
		f: "park",
		e: "drop"
	},
	"Buoy Laundromat": {
		n: "Agitated Otter Wash",
		c: "#1f7a82",
		f: "round",
		e: "bubbles"
	},
	"Osprey Sushi": {
		n: "Rice to Sea You",
		c: "#14304a",
		f: "plain",
		e: "rice"
	},
	"Cedar Outfitters": {
		n: "One More Layer",
		c: "#56632b",
		f: "park",
		e: "coat"
	},
	"Snowcap Arcade": {
		n: "Insert Clam Arcade",
		c: "#6d2f6a",
		f: "chunky",
		e: "stick"
	},
	"Puffin Flowers": {
		n: "Petal to the Meadow",
		c: "#a83f62",
		f: "round",
		e: "flower"
	},
	"Geoduck Scoops": {
		n: "Glacier Melt Scoops",
		c: "#2f76a5",
		f: "chunky",
		e: "cone"
	},
	"Foghorn Dental": {
		n: "Tooth or Tide Dental",
		c: "#11596b",
		f: "round",
		e: "tooth"
	},
	"Fogbank Shoes": {
		n: "Webbed Feet Shoes",
		c: "#5a2c52",
		f: "round",
		e: "boot"
	},
	"Otter Garden Center": {
		n: "Moss Is Winning",
		c: "#3c5f2a",
		f: "park",
		e: "leaf"
	},
	"Heron Credit Union": {
		n: "Sand Dollar Credit Union",
		c: "#1f4e5f",
		f: "plain",
		e: "dollar"
	},
	"Huckleberry Motel": {
		n: "Ebb Inn Flow Motel",
		c: "#3a3f7a",
		f: "park",
		e: "moon"
	},
	"Sou'wester Electronics": {
		n: "No Signal Electronics",
		c: "#3b3f4a",
		f: "round",
		e: "mast"
	},
	"Elk Rentals": {
		n: "Paddle Royale Rentals",
		c: "#9c3a24",
		f: "chunky",
		e: "paddle"
	},
	"Orca Chicken": {
		n: "Fowl Weather Chicken",
		c: "#a86a12",
		f: "chunky",
		e: "hen"
	},
	"Rain Barrel Diner": {
		n: "Overcast Easy Diner",
		c: "#1f6c7a",
		f: "chunky",
		e: "egg"
	}
};
const shopName = (was) => SHOPS[was]?.n ?? was;
SHOPS["Hemlock Bakery"].n, SHOPS["Otter Garden Center"].n, OURS.transit;
OURS.transit;
const fmt = new Map();
const minute = new Map();
function localClock(ms, tz) {
	const at = Math.floor(ms / 6e4);
	let c = minute.get(tz);
	if (!c || c.at !== at) {
		let f = fmt.get(tz);
		if (!f) fmt.set(tz, f = new Intl.DateTimeFormat("en-US", {
			timeZone: tz,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			weekday: "short",
			hourCycle: "h23"
		}));
		const o = {};
		for (const p of f.formatToParts(new Date(at * 6e4))) o[p.type] = p.value;
		minute.set(tz, c = {
			at,
			ymd: o.year + o.month + o.day,
			dow: [
				"Mon",
				"Tue",
				"Wed",
				"Thu",
				"Fri",
				"Sat",
				"Sun"
			].indexOf(o.weekday),
			sec: +o.hour * 3600 + +o.minute * 60 + +o.second
		});
	}
	return {
		ymd: c.ymd,
		dow: c.dow,
		sec: c.sec + (ms - at * 6e4) / 1e3
	};
}
// src/regions/live.ts
const DAY = 864e5;
const cal = new Map();
function calendar(ms, tz) {
	const k = Math.floor(ms / 6e4), o = cal.get(tz);
	if (o && o.k === k) return o;
	const c = localClock(k * 6e4, tz), y = +c.ymd.slice(0, 4), m = +c.ymd.slice(4, 6), d = +c.ymd.slice(6, 8), n = {
		k,
		y,
		m,
		d,
		off: Date.UTC(y, m - 1, d) + Math.round(c.sec) * 1e3 - k * 6e4
	};
	cal.set(tz, n);
	return n;
}
function realClock(ms, tz) {
	const w = ms + calendar(ms, tz).off;
	return {
		day: Math.floor(w / DAY) - 4,
		hour: w % DAY / 36e5
	};
}
// src/regions/pa/nature/routes.ts
const ROUTES = {
	cirque: [
		-4896,
		16452.9,
		-4894.3,
		16450.4,
		-4887.7,
		16445.7,
		-4856.7,
		16433.5,
		-4833.2,
		16421.5,
		-4816.4,
		16410.8,
		-4815.2,
		16393.6,
		-4814.3,
		16387.8,
		-4812.2,
		16382.3,
		-4798.6,
		16372.9,
		-4787.1,
		16366.6,
		-4783.4,
		16358.4,
		-4783.3,
		16342.3,
		-4788.1,
		16334.8,
		-4789.5,
		16333.5,
		-4791.9,
		16332.7,
		-4794.7,
		16332.7,
		-4800.2,
		16335.5,
		-4804.5,
		16335.5,
		-4814,
		16333,
		-4823.3,
		16332.4,
		-4852.9,
		16328.6,
		-4865.3,
		16328.9,
		-4874.6,
		16330.5,
		-4883.1,
		16329.5,
		-4894.4,
		16326.1,
		-4916.1,
		16328.6,
		-4930.1,
		16328.8,
		-4939.9,
		16327.8,
		-4953.4,
		16321.8,
		-4977.9,
		16316.7,
		-4985.4,
		16314.7,
		-5000.7,
		16309.4,
		-5009.7,
		16310,
		-5013.8,
		16309.4,
		-5039,
		16298.6,
		-5045.7,
		16290.4,
		-5048.5,
		16289.6,
		-5050.1,
		16291.2,
		-5052.4,
		16298.4,
		-5054.1,
		16300.3,
		-5084.9,
		16307.3,
		-5088.9,
		16308.4,
		-5093.4,
		16310.7,
		-5097.8,
		16316.3,
		-5101.6,
		16323.7,
		-5111.3,
		16339.2,
		-5121.3,
		16350.4,
		-5131.5,
		16357.1,
		-5151,
		16367.1,
		-5166.8,
		16372.4,
		-5178.5,
		16374.3,
		-5199.9,
		16372.7,
		-5206.4,
		16374.7,
		-5213.4,
		16379.7,
		-5218.7,
		16385.8,
		-5219.8,
		16390.5,
		-5216.1,
		16401,
		-5212.4,
		16416.4,
		-5212.6,
		16422,
		-5215.3,
		16426.6,
		-5220.3,
		16430.9,
		-5222.3,
		16433.5,
		-5226.5,
		16444.7,
		-5228,
		16457.1,
		-5231,
		16466.5,
		-5236.5,
		16476.1,
		-5239.3,
		16479.2,
		-5247.2,
		16483.5,
		-5260.5,
		16486,
		-5264.4,
		16487.8,
		-5265.8,
		16490.4,
		-5264.7,
		16493.8,
		-5265.7,
		16496.1
	],
	high: [
		-4783.3,
		16342.3,
		-4771.6,
		16337.4,
		-4765.8,
		16330.1,
		-4760.8,
		16303.8,
		-4757.3,
		16299.8,
		-4754.4,
		16300.7,
		-4747,
		16311,
		-4744.3,
		16311.4,
		-4743,
		16308.9,
		-4739.8,
		16298.5,
		-4735.9,
		16296.7,
		-4729.1,
		16300.4,
		-4720.3,
		16294.1,
		-4712.4,
		16267.3,
		-4706,
		16240.4,
		-4674.9,
		16209.2,
		-4648.1,
		16179.6,
		-4648.6,
		16193.7,
		-4656.4,
		16222.1,
		-4653.5,
		16245.4,
		-4647.7,
		16259.5,
		-4643.4,
		16271.9,
		-4634.8,
		16286.5,
		-4634.1,
		16289.2,
		-4636.6,
		16292.1,
		-4643.5,
		16292.7,
		-4644.2,
		16294.3,
		-4635.5,
		16309.5,
		-4614.9,
		16325.5,
		-4597.5,
		16347.8,
		-4594.1,
		16352.6,
		-4594.4,
		16354.4,
		-4599.5,
		16356.6,
		-4607,
		16357.6,
		-4614.1,
		16352.7,
		-4620.4,
		16351.1,
		-4626.1,
		16354.6,
		-4628.8,
		16357.8,
		-4630.5,
		16363.2,
		-4634.2,
		16368,
		-4656,
		16379.5,
		-4665.2,
		16387.3,
		-4678.2,
		16396.2,
		-4690,
		16401.7,
		-4711.4,
		16405.7,
		-4726.3,
		16412.3,
		-4743.5,
		16423.4,
		-4753,
		16427,
		-4761.4,
		16427.3,
		-4773.2,
		16424.7,
		-4786.6,
		16417.6,
		-4797.5,
		16412.9,
		-4816.4,
		16410.8
	],
	hill: [
		-6584.5,
		15714.3,
		-6584.7,
		15704.5,
		-6579.1,
		15661.8,
		-6583.4,
		15630.3,
		-6588.1,
		15617.8,
		-6597.7,
		15603.2,
		-6618.7,
		15573.7,
		-6633.2,
		15542.9,
		-6640.1,
		15521.1,
		-6648.7,
		15510.4,
		-6664.3,
		15500.3,
		-6695.9,
		15485,
		-6766.2,
		15455.3,
		-6777.2,
		15449.5,
		-6785.1,
		15444.5,
		-6789.7,
		15437.9,
		-6791.7,
		15433.2,
		-6792.9,
		15428.4,
		-6799.2,
		15378.9,
		-6801.2,
		15372.5,
		-6808.5,
		15357.4,
		-6849.6,
		15299.2,
		-6878.4,
		15246.8,
		-6883.2,
		15239.1,
		-6886.1,
		15235.5,
		-6889.9,
		15232.1,
		-6900,
		15225.2,
		-6907.6,
		15218.8,
		-6921.9,
		15203,
		-6931.7,
		15196.6,
		-6962.7,
		15185.4,
		-6973.6,
		15179.9,
		-6979.4,
		15174.6,
		-6990.9,
		15159.2,
		-6995.6,
		15153.7,
		-7003,
		15147.5,
		-7041.8,
		15126.5,
		-7057.8,
		15116.8,
		-7064.8,
		15111.3,
		-7083.2,
		15093.9,
		-7101.5,
		15080.7,
		-7113.3,
		15073.1,
		-7125.5,
		15066.8,
		-7158.3,
		15053.4,
		-7218.7,
		15026.4,
		-7264.9,
		15000.5,
		-7281.6,
		14993.9,
		-7294.6,
		14990.4,
		-7299.8,
		14990.6,
		-7318,
		14996.4,
		-7336.2,
		15000.5,
		-7366.2,
		15004.4,
		-7382.7,
		15008.1,
		-7401.4,
		15013.7,
		-7458,
		15022.7,
		-7464.6,
		15022,
		-7472.1,
		15018.8,
		-7477.1,
		15015.7,
		-7481.9,
		15011.7,
		-7485.3,
		15007.7,
		-7487.8,
		15002.7,
		-7488.9,
		14998.4,
		-7491.5,
		14983.4,
		-7517.1,
		14919.7,
		-7527.1,
		14892.1,
		-7531.1,
		14875.3,
		-7532.7,
		14861.4,
		-7533,
		14837.1,
		-7534.5,
		14806.4,
		-7534.3,
		14758.3,
		-7532.2,
		14740.3,
		-7520.8,
		14706.2,
		-7512.9,
		14675.7,
		-7512.7,
		14670.3,
		-7514.2,
		14664.9,
		-7522.4,
		14650.4,
		-7523.7,
		14645.4,
		-7525.5,
		14629.4,
		-7527.2,
		14621.9,
		-7530.2,
		14614.4,
		-7534.3,
		14607.7,
		-7537.8,
		14603.9,
		-7552.1,
		14593,
		-7557.9,
		14587.7,
		-7566.5,
		14578.6,
		-7576.8,
		14566.3,
		-7582,
		14561.6,
		-7604.6,
		14544.5,
		-7612.5,
		14537.4,
		-7623.3,
		14526.3,
		-7628.4,
		14520.2,
		-7633.8,
		14511.7,
		-7638.6,
		14502.7,
		-7650.6,
		14475.8,
		-7659.3,
		14454.9,
		-7660.6,
		14448.5,
		-7660,
		14447.1,
		-7657.6,
		14444.9,
		-7652.7,
		14444,
		-7643.5,
		14446.3,
		-7631.5,
		14451.2,
		-7618.9,
		14453.9,
		-7597.3,
		14455.6,
		-7589.5,
		14454.7,
		-7586.4,
		14452.9,
		-7585.2,
		14449.9,
		-7586.3,
		14446.2,
		-7598.4,
		14434.6,
		-7602,
		14429.8,
		-7610.5,
		14415.4,
		-7621.6,
		14389.7,
		-7624,
		14382.2,
		-7623.8,
		14376.8,
		-7621.7,
		14373.5,
		-7619.9,
		14372.4,
		-7614.9,
		14371.8,
		-7612.1,
		14372.4,
		-7600.7,
		14377.8,
		-7588.1,
		14382.5,
		-7568.3,
		14386.7,
		-7552.9,
		14388.3,
		-7549.1,
		14388.2,
		-7544.5,
		14386.9,
		-7538,
		14381.7,
		-7533.9,
		14375.3,
		-7532.9,
		14372,
		-7532.2,
		14364.3,
		-7533.4,
		14344.7,
		-7537.9,
		14322.8,
		-7539.3,
		14308.6,
		-7539.4,
		14295.7,
		-7538,
		14285.5,
		-7534.8,
		14275.9,
		-7523.6,
		14256,
		-7512.1,
		14236.8,
		-7509,
		14232.4,
		-7504.9,
		14228.3,
		-7500.8,
		14226.1,
		-7496.1,
		14225.1,
		-7474.3,
		14226,
		-7450.1,
		14228.4,
		-7435.2,
		14229.1,
		-7416.3,
		14228.5,
		-7399.1,
		14226.2,
		-7389.9,
		14226.1,
		-7384.2,
		14226.9,
		-7378.1,
		14229.2
	],
	switch: [
		-2345.3,
		14638,
		-2349.6,
		14621.8,
		-2352.1,
		14604.3,
		-2350.3,
		14600.8,
		-2345.7,
		14601.1,
		-2340.7,
		14608.6,
		-2335.1,
		14615.3,
		-2331.1,
		14615.5,
		-2329.5,
		14609.9,
		-2332.4,
		14602.4,
		-2331.4,
		14595.9,
		-2325.6,
		14595,
		-2319,
		14600,
		-2312.5,
		14612.8,
		-2302.4,
		14628,
		-2281.1,
		14684.6,
		-2273.2,
		14701.7,
		-2269,
		14706.9,
		-2263.6,
		14707.1,
		-2267.2,
		14666.8,
		-2265.6,
		14636,
		-2263.7,
		14621.7,
		-2259.8,
		14605.6,
		-2256.9,
		14584.6,
		-2257.6,
		14566.1,
		-2278.3,
		14524,
		-2278.9,
		14516.6,
		-2274.7,
		14512.5,
		-2267.5,
		14510.5,
		-2257.3,
		14513.6,
		-2254.9,
		14513.4,
		-2253.8,
		14509.2,
		-2265.1,
		14485,
		-2264.1,
		14480.6,
		-2258.9,
		14479.5,
		-2245.9,
		14483.7,
		-2238.9,
		14488.4,
		-2230.2,
		14499.4,
		-2227.8,
		14499.4,
		-2230.8,
		14477.8,
		-2235,
		14467,
		-2242.9,
		14459.8,
		-2233.9,
		14454.5,
		-2239.1,
		14447.4,
		-2247.6,
		14444.2,
		-2236.4,
		14440.5,
		-2243.2,
		14432.3,
		-2252.1,
		14424.4,
		-2252.1,
		14414.6,
		-2262,
		14407,
		-2268.6,
		14400.7,
		-2275.3,
		14389.1,
		-2282.6,
		14378.2,
		-2273,
		14380.6,
		-2266.6,
		14383.8,
		-2252.5,
		14387.1,
		-2249.9,
		14386.3,
		-2254,
		14378.1,
		-2263.4,
		14367.8,
		-2273,
		14355.8,
		-2278.3,
		14346,
		-2285.7,
		14334.4,
		-2293.8,
		14323.3,
		-2298.2,
		14305.9,
		-2304.4,
		14300.9,
		-2309.7,
		14291.8,
		-2315.1,
		14286.9,
		-2320.3,
		14281,
		-2329,
		14267.4,
		-2341.4,
		14258.9,
		-2351.8,
		14222.1,
		-2365.1,
		14208.8,
		-2359.7,
		14209.1,
		-2354,
		14211.3,
		-2346.7,
		14215.9,
		-2341.3,
		14227,
		-2329.1,
		14239.3,
		-2317.3,
		14245.9,
		-2295.5,
		14252.8,
		-2285.2,
		14257.2,
		-2250.9,
		14274.2,
		-2237.8,
		14282.9,
		-2225.2,
		14293.6,
		-2214.3,
		14294.2,
		-2212.9,
		14289.2,
		-2219.8,
		14280.6,
		-2224.2,
		14269,
		-2235.6,
		14249,
		-2242.7,
		14237.4,
		-2249.3,
		14228.3,
		-2255.3,
		14221.9,
		-2268.5,
		14204.2,
		-2279,
		14187.3,
		-2283.9,
		14175.6,
		-2253.8,
		14193.3,
		-2238.1,
		14199.1,
		-2224,
		14202.9,
		-2205.6,
		14211.9,
		-2208,
		14205,
		-2215.9,
		14195.2,
		-2224.9,
		14185.6,
		-2235.4,
		14177.2,
		-2240.3,
		14170.8,
		-2246.9,
		14165.1,
		-2252.6,
		14161.6,
		-2249.2,
		14148.9,
		-2254.3,
		14137.5,
		-2260.4,
		14128.2,
		-2270.9,
		14118,
		-2281.3,
		14110.5,
		-2307.6,
		14099.7,
		-2316.3,
		14096.6,
		-2336.3,
		14093.3,
		-2328.8,
		14087.9,
		-2310.2,
		14085.6,
		-2281.3,
		14085.3,
		-2257.3,
		14086.8,
		-2265.8,
		14075.4,
		-2272.3,
		14070.5,
		-2291.4,
		14061.4,
		-2311.4,
		14049.8,
		-2333.6,
		14038.2,
		-2350.6,
		14030.5,
		-2360.3,
		14021.6,
		-2341.3,
		14020.1,
		-2318.8,
		14022.5,
		-2301.5,
		14021.6,
		-2283.1,
		14024,
		-2294.1,
		14017.5,
		-2332,
		14001.9,
		-2350.1,
		13990.9,
		-2367.8,
		13982.2,
		-2378.6,
		13974.6,
		-2391.9,
		13962.9,
		-2411.5,
		13949.2,
		-2420.5,
		13941.1,
		-2414.2,
		13939.4,
		-2405.6,
		13940.4,
		-2395.8,
		13944.2,
		-2356.1,
		13953.2,
		-2335,
		13957,
		-2314.8,
		13962.3,
		-2328,
		13952,
		-2355.2,
		13939.1,
		-2367,
		13932.4,
		-2403,
		13909.4,
		-2413.6,
		13905.9,
		-2405.1,
		13905.1,
		-2393.5,
		13907.2,
		-2379.4,
		13908,
		-2353.6,
		13907.4,
		-2341.7,
		13908,
		-2330.2,
		13907.4,
		-2340.7,
		13899.2,
		-2351.9,
		13892.1,
		-2366.8,
		13880,
		-2359.9,
		13879.1,
		-2338.9,
		13881.1,
		-2329.1,
		13884.1,
		-2297.7,
		13887.8,
		-2278.2,
		13894.3,
		-2262.9,
		13889.9,
		-2254.3,
		13888.9,
		-2239.5,
		13889.5,
		-2229.6,
		13885.4
	],
	forest: [
		417.6,
		9371.9,
		435.4,
		9412.8,
		462,
		9434.5,
		491,
		9438.8,
		589.6,
		9493.6,
		621.3,
		9515.2,
		654.8,
		9530.2,
		736.2,
		9498,
		782.9,
		9499.5,
		847,
		9493.1,
		895.4,
		9507.1,
		980.8,
		9527.4,
		1056.5,
		9523,
		1137.9,
		9516.7,
		1203.7,
		9494.1,
		1267.3,
		9501.9,
		1332.9,
		9500.6,
		1387.4,
		9473.8,
		1457.8,
		9474.2,
		1485.1,
		9481.8,
		1514.1,
		9470.1,
		1531.7,
		9470.1,
		1579.8,
		9487.3,
		1600.2,
		9475.6,
		1615.1,
		9450.8,
		1642,
		9436.9,
		1694.7,
		9420.2,
		1763.1,
		9417.9,
		1817.5,
		9436.1,
		1865,
		9441.2,
		1900.5,
		9423.2,
		1974.8,
		9405.2,
		2029.3,
		9400.6,
		2083.6,
		9405.7,
		2113.2,
		9397.1,
		2187.9,
		9350.4,
		2264.8,
		9317.3,
		2309.9,
		9272.9,
		2378.8,
		9249.4,
		2433.1,
		9252.8,
		2489.3,
		9210.1,
		2558.3,
		9178.5,
		2615.9,
		9172.4,
		2708.6,
		9193.6,
		2751.6,
		9217.8,
		2812.4,
		9218.1,
		2866.7,
		9234.3,
		2906.6,
		9248.9,
		2927.4,
		9244.2,
		2927.7,
		9186.8,
		2958.2,
		9167.8,
		2996.5,
		9199.9,
		3060.5,
		9185.9,
		3103.8,
		9157.4,
		3131.1,
		9135.2,
		3166.3,
		9146.5,
		3289.2,
		9203,
		3322.6,
		9231.8,
		3365.9,
		9219.3,
		3437.7,
		9245.2,
		3514.4,
		9264.7
	],
	creek: [
		295.4,
		2070,
		281.3,
		2060,
		265.4,
		2049.8,
		253.3,
		2037.7,
		245.2,
		2020.2,
		240.7,
		1996.3,
		222.2,
		1983.5,
		192.1,
		1992.4,
		177.2,
		2003.9,
		159.8,
		2021.7,
		160,
		2035.8,
		162.8,
		2046.2,
		162.9,
		2055.7,
		145.5,
		2054.5,
		142.8,
		2053.3,
		136.4,
		2053.2,
		125.1,
		2042.9,
		113.7,
		2025.9,
		113.3,
		2005.9,
		114.6,
		1985.8,
		124.6,
		1960.7,
		134.2,
		1959.1,
		144.1,
		1961.7,
		146,
		1968.7,
		151.3,
		1974.8,
		155.1,
		1971.4,
		153.8,
		1961.7,
		154.4,
		1955.6,
		159.2,
		1952.6,
		165.1,
		1953.2,
		170.4,
		1955.8,
		176.8,
		1950.2,
		177.7,
		1937.5,
		180.4,
		1934.7,
		183.7,
		1934.5,
		186.1,
		1937.3,
		188.5,
		1944.4,
		185.8,
		1951.9,
		186.3,
		1956.2,
		189.5,
		1955.4,
		190.6,
		1950.1,
		196.5,
		1938.5,
		200.9,
		1926.5,
		206.3,
		1918.8,
		215,
		1919.7,
		224.2,
		1926.9,
		231.9,
		1928.3,
		235.4,
		1922.7,
		236.1,
		1914.6,
		229.5,
		1910.3,
		227.3,
		1903,
		229.5,
		1895.8,
		237.7,
		1891.9,
		246.3,
		1892.4,
		258.3,
		1898,
		272.2,
		1924.9,
		301.6,
		1944.9,
		311.9,
		1964.9,
		310.2,
		1984.8,
		301.3,
		2001.5,
		303.8,
		2021.1,
		316.3,
		2042.4
	],
	living: [
		358,
		2131.6,
		355.1,
		2135.2,
		350.7,
		2136.8,
		341.3,
		2138.7,
		343,
		2142.7,
		352,
		2144.3,
		356,
		2145.9,
		364,
		2150.2,
		367.3,
		2153,
		368.3,
		2157.2,
		365.1,
		2160.7,
		355.5,
		2161.9,
		350.9,
		2163,
		342.5,
		2166.6,
		337.3,
		2166.5,
		323.3,
		2164.1,
		318.7,
		2164.5,
		293.7,
		2177.1,
		286.1,
		2182.6,
		281.9,
		2184.2,
		272.5,
		2186.1,
		267.7,
		2186.5,
		258.7,
		2185.8,
		246,
		2181,
		241.4,
		2180.2,
		236.8,
		2180.7,
		233,
		2183.7,
		230.9,
		2187.9,
		229.5,
		2191.8,
		229.7,
		2196.6,
		231.3,
		2200.8,
		236.2,
		2208.6,
		239.6,
		2212.2,
		242,
		2216.2,
		243.6,
		2220.4,
		246.8,
		2217.4,
		251.8,
		2204.9,
		255.6,
		2207.5,
		258.8,
		2215.9,
		263.3,
		2223.7,
		266.7,
		2226.9,
		269.5,
		2230.7,
		273,
		2233.5,
		277,
		2235.5,
		285.6,
		2237.1,
		299.4,
		2236.4,
		308.2,
		2238.3,
		321.4,
		2234.1,
		330.1,
		2233.8,
		356.1,
		2235.5,
		360.1,
		2233.2,
		389.8,
		2201.3,
		392.7,
		2197.9,
		394.1,
		2193.5,
		393.5,
		2188.8,
		390.7,
		2185.2,
		378,
		2172.9,
		374,
		2170.7,
		369.2,
		2169.5,
		350.5,
		2167.4
	],
	shore: [
		58.6,
		-177.9,
		391.8,
		28.9,
		427.4,
		50.6,
		440.1,
		56.3,
		452,
		60.1,
		481,
		65.8,
		665.4,
		88.4,
		726.1,
		92.1,
		745.1,
		94.2,
		801.9,
		104.7,
		814.9,
		107.7,
		874,
		118.7,
		895.6,
		123.5,
		918.8,
		126.5,
		946.5,
		132.9,
		960.5,
		137.1,
		973.2,
		143,
		980.1,
		150.6,
		988.2,
		158.2,
		995.2,
		161.4,
		1000.4,
		162.4,
		1014.8,
		160.7,
		1023.8,
		161,
		1030.7,
		162.4,
		1038.7,
		167.4,
		1172.9,
		226.2,
		1213.3,
		241.7,
		1264.5,
		260.3,
		1277.7,
		263.5,
		1303,
		272.2,
		1379.9,
		294,
		1404,
		299.2,
		1448.2,
		306,
		1510.5,
		310.3,
		1562.9,
		309.5,
		1595.6,
		303.9,
		1676.4,
		288.3,
		1709.2,
		285.9,
		1740.9,
		284.6,
		1756.9,
		288.5,
		1782.2,
		298.4,
		1873.8,
		341.9,
		1913,
		359.3,
		2001.8,
		388.9,
		2037,
		401.2,
		2052.1,
		405.7,
		2099.9,
		415.7,
		2245.4,
		444.6,
		2268,
		447.9,
		2283.9,
		451.5,
		2307.2,
		454.7,
		2327,
		458.2,
		2337.7,
		459.1,
		2350.7,
		461.3,
		2389.1,
		466,
		2395.7,
		467.4,
		2443.6,
		472.5,
		2471.9,
		476.4,
		2487.7,
		479.9,
		2498.8,
		483.4,
		2529.2,
		488.6,
		2551.9,
		491.3,
		2565.9,
		493.8,
		2586.3,
		494.6,
		2598,
		497.8,
		2625.7,
		501.1,
		2653.4,
		502.9,
		2666.1,
		501.7,
		2684.5,
		503.7,
		2702.5,
		504.2,
		2729.3,
		503.1,
		2741.5,
		501.7,
		2767.4,
		501.3,
		2777.4,
		499.5,
		2793.9,
		499.8,
		2815.5,
		496.7
	]
};
// src/regions/pa/nature/ground.ts
const hike = (id, n, hard, t, made) => {
	const p = ROUTES[id], X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2);
	let len = 0;
	for (let i = 2; i < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
	return {
		id,
		n,
		t,
		hard,
		made,
		p,
		len,
		box: [
			Math.min(...X),
			Math.min(...Z),
			Math.max(...X),
			Math.max(...Z)
		]
	};
};
const HIKES = [
	hike("living", "Living Forest Trail", "Easy", "A level loop under tall firs, right behind the visitor center in town."),
	hike("creek", "Peabody Creek Loop", "Easy", "Down to the creek and back up, five minutes from downtown and a world away."),
	hike("shore", "Waterfront Trail", "Easy", "From City Pier east along the harbor. Watch for seals and herons."),
	hike("forest", "Heart of the Forest Trail", "Moderate", "Old forest from Heart O’ the Hills to a quiet creek. Nothing to see but trees, which is the point.", "D"),
	hike("cirque", "Cirque Rim Trail", "Easy", "Along the edge of Hurricane Ridge, with the strait and the town far below.", "A"),
	hike("high", "High Ridge Trail", "Easy", "A short climb over the meadow to the best seats on the ridge.", "D"),
	hike("hill", "Hurricane Hill Trail", "Moderate", "From the end of the road to a summit in the middle of everything.", "A"),
	hike("switch", "Switchback Trail", "Hard", "Up, and up, and up, to Klahhane Ridge. It does not kid around.", "D")
];
function along$1(p, s) {
	for (let i = 0; i + 3 < p.length; i += 2) {
		const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz);
		if (s <= l || i + 5 >= p.length) {
			const t = Math.min(1, s / (l || 1));
			return {
				x: p[i] + dx * t,
				z: p[i + 1] + dz * t,
				ux: dx / (l || 1),
				uz: dz / (l || 1)
			};
		}
		s -= l;
	}
	return {
		x: p[0],
		z: p[1],
		ux: 0,
		uz: 1
	};
}
const rests = (id, n) => {
	const h = HIKES.find((q) => q.id === id);
	return Array.from({ length: n }, (_, i) => {
		const q = along$1(h.p, h.len * i / (n - 1));
		return {
			x: q.x,
			z: q.z
		};
	});
};
const beside = (id, k, off) => {
	const h = HIKES.find((q) => q.id === id), q = along$1(h.p, h.len * k);
	return [q.x - q.uz * off, q.z + q.ux * off];
};
const GLADES = {
	jay: beside("living", .45, 7),
	thrush: beside("creek", .5, 6),
	deep: beside("forest", .35, 7),
	owl: beside("creek", .75, 6),
	camp: beside("high", .3, 4),
	rim: beside("cirque", .5, 5),
	hill: beside("hill", .35, 6),
	high: beside("high", .7, 7),
	raven: beside("cirque", .2, 9),
	top: beside("hill", .8, 9)
};
Object.values(GLADES);
// src/game/pets.ts
const price$1 = (id) => SHOP.find((i) => i.id === id).price;
const PETS = [
	{
		id: "dog",
		n: "Biscuit",
		what: "husky puppy",
		price: 300,
		tricks: [
			"sit",
			"shake",
			"roll over",
			"play dead"
		],
		blurb: "Good boy. Has never had a bad thought.",
		shop: REGION.uw ? void 0 : "pet-dog"
	},
	{
		id: "cat",
		n: "Mittens",
		what: "orange cat",
		price: 150,
		tricks: [
			"sit",
			"ignore you on purpose",
			"spin"
		],
		blurb: "Will love you on her own schedule.",
		shop: REGION.uw ? void 0 : "pet-cat"
	},
	{
		id: "goose",
		n: "Regret",
		what: "goose",
		price: 90,
		tricks: [
			"honk on command",
			"chase someone",
			"stare into your soul"
		],
		blurb: "Regrets nothing. The name is for you."
	},
	{
		id: "crow",
		n: "Poe",
		what: "crow",
		price: price$1("pet-crow"),
		tricks: ["caw", "steal some fries"],
		blurb: "Sits on your shoulder. Steals fries.",
		shop: "pet-crow"
	},
	{
		id: "corgi",
		n: "Waffles",
		what: "corgi",
		price: price$1("pet-corgi"),
		tricks: [
			"sit",
			"spin",
			"roll over",
			"play dead"
		],
		blurb: "Mostly loaf. Some dog.",
		shop: "pet-corgi"
	}
];
// src/regions/pa/trade/rooms.ts
const HOMES = [
	{
		n: "The Crow’s Nest studio",
		t: "One small room over First Street. Everything is within reach, because it has to be.",
		rent: 180,
		usd: 3600,
		b: 357,
		door: [
			-161.6,
			-64.2,
			2.6
		],
		wall: [
			-164.46,
			-67.1,
			-157.76,
			-63.01
		],
		at: 3.92,
		w: 6.4,
		d: 6.4,
		h: 2.7,
		up: 4.5,
		g: 6.82,
		windows: 2
	},
	{
		n: "Laurel Street flat",
		t: "Room for a table and friends, with three windows over the street.",
		rent: 320,
		usd: 6400,
		b: 322,
		door: [
			-190.15,
			-143.02,
			2.6
		],
		wall: [
			-200.49,
			-150.2,
			-179.1,
			-137.02
		],
		at: 12.5,
		w: 9,
		d: 7.6,
		h: 2.8,
		up: 4.9,
		g: 5.55,
		windows: 3
	},
	{
		n: "Harbor loft",
		t: "The top floor. The whole harbor out of the window, and a long way to carry a sofa.",
		rent: 650,
		usd: 13e3,
		b: 302,
		door: [
			-63.3,
			-22.1,
			-2.1
		],
		wall: [
			-56.69,
			-34.95,
			-83.4,
			-51.02
		],
		at: 17.15,
		w: 12.4,
		d: 9.6,
		h: 3.1,
		up: 14.7,
		g: 10.72,
		windows: 4
	}
];
const GAP = .3;
function frame(u) {
	const [a, b, c, d] = u.wall, l = Math.hypot(c - a, d - b), dx = (c - a) / l, dz = (d - b) / l, nx = -dz, nz = dx, k = u.d / 2 + GAP;
	return {
		x: a + dx * u.at - nx * k,
		y: u.g + u.up,
		z: b + dz * u.at - nz * k,
		yaw: Math.atan2(nx, nz)
	};
}
const doorX = (u) => u.w / 2 - .95;
const kitchen = (u) => [Math.min(3.4, u.w - 3.2), .68];
const WALLS = [
	"#e9e3d6",
	"#cfd9d2",
	"#b9cbd6",
	"#d9b9a0",
	"#8fa58c",
	"#5f7f8f",
	"#c9a24a",
	"#7a4a4a",
	"#a8794f",
	"#e9d9c4",
	"#a9bfca",
	"#c9d6c6"
];
const FLOORS = [
	"#a9774a",
	"#7a4f2e",
	"#cbb08a",
	"#4b3a30",
	"#8d8d8a",
	"#6c7f86",
	"#e8e4da",
	"#dfe6e4"
];
const DYES = [
	"",
	"#8a3b2e",
	"#2f5a6a",
	"#c9a24a",
	"#4d6b3c",
	"#5a3f6a",
	"#e9e3d6",
	"#33383b",
	"#c9765a"
];
const FOREVER = 9e14;
const BACK = .75;
const owns = (h) => !!h && h.until >= 9e14;
const PIECES = {
	bed: {
		n: "Bed",
		usd: 320,
		w: 1.5,
		d: 2.05,
		h: .55,
		sit: [.5, .75],
		dye: ["#3f6a7a"]
	},
	sofa: {
		n: "Sofa",
		usd: 380,
		w: 2,
		d: .9,
		h: .8,
		sit: [.44, .12],
		dye: ["#6b7f6a", "#7b9079"]
	},
	armchair: {
		n: "Armchair",
		usd: 190,
		w: .9,
		d: .9,
		h: .9,
		sit: [.44, .1],
		dye: ["#a5532f", "#b8653f"]
	},
	table: {
		n: "Dining table",
		usd: 160,
		w: 1.5,
		d: .85,
		h: .76,
		top: .76,
		dye: ["#8f6239", "#a9774a"]
	},
	chair: {
		n: "Kitchen chair",
		usd: 45,
		w: .46,
		d: .48,
		h: .9,
		sit: [.46, .04],
		dye: ["#8f6239", "#b98a58"]
	},
	coffee: {
		n: "Coffee table",
		usd: 90,
		w: 1.1,
		d: .55,
		h: .42,
		top: .425,
		dye: ["#5a3a22", "#7a4f2e"]
	},
	desk: {
		n: "Desk",
		usd: 170,
		w: 1.3,
		d: .65,
		h: .76
	},
	shelf: {
		n: "Bookshelf",
		usd: 140,
		w: .95,
		d: .34,
		h: 1.9
	},
	dresser: {
		n: "Dresser",
		usd: 150,
		w: 1.1,
		d: .5,
		h: .87,
		top: .87,
		dye: ["#cfc6b4", "#dfd7c6"]
	},
	nightstand: {
		n: "Nightstand",
		usd: 55,
		w: .45,
		d: .42,
		h: .55,
		dye: ["#8f6239", "#a57848"]
	},
	lamp: {
		n: "Floor lamp",
		usd: 65,
		w: .36,
		d: .36,
		h: 1.65,
		dye: ["#3a3f42"]
	},
	plant: {
		n: "Big fern",
		usd: 40,
		w: .6,
		d: .6,
		h: 1.1
	},
	rug: {
		n: "Round rug",
		usd: 70,
		w: 2.2,
		d: 2.2,
		h: .02,
		flat: true,
		dye: ["#2f5a6a"]
	},
	tv: {
		n: "Television",
		usd: 420,
		w: 1.3,
		d: .42,
		h: 1.2
	},
	record: {
		n: "Record player",
		usd: 210,
		w: .8,
		d: .45,
		h: .8
	},
	tank: {
		n: "Fish tank",
		usd: 260,
		w: 1.1,
		d: .45,
		h: 1.25
	},
	stove: {
		n: "Wood stove",
		usd: 480,
		w: .7,
		d: .6,
		h: 1.1
	},
	guitar: {
		n: "Guitar on a stand",
		usd: 180,
		w: .45,
		d: .4,
		h: 1.05
	},
	kayak: {
		n: "Kayak for the wall",
		usd: 350,
		w: 2.9,
		d: .34,
		h: .5,
		wall: true,
		dye: ["#d8552a"]
	},
	trophy: {
		n: "Mounted salmon",
		usd: 240,
		w: .95,
		d: .14,
		h: .4,
		wall: true
	},
	clock: {
		n: "Tide clock",
		usd: 60,
		w: .4,
		d: .08,
		h: .4,
		wall: true
	},
	potlamp: {
		n: "Crab pot lamp",
		usd: 120,
		w: .6,
		d: .6,
		h: .75
	},
	rocker: {
		n: "Rocking chair",
		usd: 130,
		w: .66,
		d: .9,
		h: 1.1,
		sit: [.45, .06],
		dye: ["#7a4f2e", "#8f6239"]
	},
	bench: {
		n: "Window bench",
		usd: 110,
		w: 1.3,
		d: .42,
		h: .47,
		sit: [.47, .02],
		dye: ["#4f7a86"]
	},
	wardrobe: {
		n: "Wardrobe",
		usd: 260,
		w: 1.1,
		d: .56,
		h: 1.95,
		dye: ["#6d4a2f", "#835a3a"]
	},
	console: {
		n: "Long side table",
		usd: 120,
		w: 1.4,
		d: .36,
		h: .8,
		top: .8,
		dye: ["#8a6642", "#a07a4f"]
	},
	scope: {
		n: "Telescope",
		usd: 290,
		w: .75,
		d: .75,
		h: 1.5
	},
	easel: {
		n: "Easel and a half-done painting",
		usd: 95,
		w: .7,
		d: .6,
		h: 1.6
	},
	tree: {
		n: "Little fir with lights",
		usd: 75,
		w: .9,
		d: .9,
		h: 1.7
	},
	ledge: {
		n: "Wall shelf",
		usd: 45,
		w: 1,
		d: .24,
		h: .04,
		wall: true,
		top: 1.42,
		dye: ["#8a6642"]
	},
	mirror: {
		n: "Porthole mirror",
		usd: 85,
		w: .62,
		d: .08,
		h: .62,
		wall: true
	},
	neon: {
		n: "Neon wave",
		usd: 150,
		w: .95,
		d: .06,
		h: .5,
		wall: true,
		dye: ["#58c8e8"]
	},
	oars: {
		n: "Crossed oars",
		usd: 70,
		w: 1.3,
		d: .1,
		h: 1,
		wall: true,
		dye: ["#b5452c"]
	},
	chart: {
		n: "Chart of the Strait",
		usd: 55,
		w: 1.1,
		d: .05,
		h: .75,
		wall: true
	},
	bowl: {
		n: "Bowl of apples",
		usd: 18,
		w: .3,
		d: .3,
		h: .12,
		small: true,
		dye: ["#2f6f8a"]
	},
	vase: {
		n: "Lavender in a vase",
		usd: 22,
		w: .2,
		d: .2,
		h: .32,
		small: true,
		dye: ["#3f7a8a"]
	},
	books: {
		n: "Stack of books",
		usd: 15,
		w: .28,
		d: .22,
		h: .14,
		small: true
	},
	candles: {
		n: "Three candles",
		usd: 16,
		w: .28,
		d: .16,
		h: .2,
		small: true
	},
	radio: {
		n: "Kitchen radio",
		usd: 60,
		w: .32,
		d: .16,
		h: .22,
		small: true,
		dye: ["#b5452c"]
	},
	globe: {
		n: "Globe",
		usd: 48,
		w: .28,
		d: .28,
		h: .4,
		small: true
	},
	gull: {
		n: "Carved gull",
		usd: 35,
		w: .34,
		d: .16,
		h: .28,
		small: true
	},
	tower: {
		n: "Little lighthouse",
		usd: 40,
		w: .2,
		d: .2,
		h: .42,
		small: true,
		dye: ["#b5452c"]
	},
	ship: {
		n: "Ship in a bottle",
		usd: 65,
		w: .36,
		d: .16,
		h: .18,
		small: true
	},
	cactus: {
		n: "Cactus",
		usd: 12,
		w: .16,
		d: .16,
		h: .26,
		small: true
	},
	desklamp: {
		n: "Shell lamp",
		usd: 44,
		w: .24,
		d: .24,
		h: .38,
		small: true,
		dye: ["#d9a08a"]
	},
	jar: {
		n: "Jar of beach glass",
		usd: 0,
		w: .2,
		d: .2,
		h: .28,
		small: true,
		earn: [
			"bf:n:",
			12,
			"Pick up 12 beach finds"
		]
	},
	float: {
		n: "Glass fishing float",
		usd: 0,
		w: .26,
		d: .26,
		h: .26,
		small: true,
		earn: [
			"fished",
			25,
			"Land 25 fish"
		]
	},
	boots: {
		n: "Working boots",
		usd: 0,
		w: .34,
		d: .34,
		h: .3,
		small: true,
		earn: [
			"gig:",
			20,
			"Finish 20 odd jobs"
		]
	},
	beacon: {
		n: "Brass ship lamp",
		usd: 0,
		w: .24,
		d: .24,
		h: .42,
		small: true,
		earn: [
			"light",
			9,
			"See The Homecoming Light to its end"
		]
	},
	prop: {
		n: "Old propeller",
		usd: 0,
		w: 1.7,
		d: .16,
		h: .3,
		wall: true,
		earn: [
			"gig:air:",
			3,
			"Finish 3 flying jobs"
		]
	},
	chute: {
		n: "Retired parachute",
		usd: 0,
		w: 2.2,
		d: .16,
		h: 1.1,
		wall: true,
		earn: [
			"jump:n",
			5,
			"Jump with a parachute 5 times"
		]
	},
	quilt: {
		n: "Patchwork quilt rug",
		usd: 0,
		w: 1.8,
		d: 1.2,
		h: .02,
		flat: true,
		shop: true
	},
	drift: {
		n: "Driftwood lamp",
		usd: 0,
		w: .4,
		d: .4,
		h: 1.3,
		shop: true
	},
	print: {
		n: "Ferry print",
		usd: 0,
		w: .8,
		d: .05,
		h: .6,
		wall: true,
		shop: true
	}
};
const corners = ([x, z, w, d, r]) => [
	[-1, -1],
	[1, -1],
	[1, 1],
	[-1, 1]
].map(([a, b]) => {
	const p = a * w / 2, q = b * d / 2;
	return [x + p * Math.cos(r) + q * Math.sin(r), z - p * Math.sin(r) + q * Math.cos(r)];
});
function hits(a, b) {
	const A = corners(a), B = corners(b);
	for (const r of [a[4], b[4]]) for (const [ux, uz] of [[Math.cos(r), -Math.sin(r)], [Math.sin(r), Math.cos(r)]]) {
		const p = A.map((c) => c[0] * ux + c[1] * uz), q = B.map((c) => c[0] * ux + c[1] * uz);
		if (Math.max(...p) < Math.min(...q) + .02 || Math.max(...q) < Math.min(...p) + .02) return false;
	}
	return true;
}
const fixed = (u) => {
	const [l, d] = kitchen(u);
	return [[
		doorX(u),
		-u.d / 2 + .5,
		1,
		1,
		0
	], [
		-u.w / 2 + l / 2,
		-u.d / 2 + d / 2,
		l,
		d,
		0
	]];
};
function fits(u, q, others) {
	const p = PIECES[q.k];
	if (!p) return false;
	const b = [
		q.x,
		q.z,
		p.w,
		p.d,
		q.r
	], F = fixed(u);
	if (hits(b, F[1]) || !p.flat && hits(b, F[0]) && !(p.small && under(q, others))) return false;
	const on = p.small ? under(q, others) : void 0;
	return !others.some((o) => {
		const e = PIECES[o.k];
		if (!e) return false;
		const B = [
			o.x,
			o.z,
			e.w,
			e.d,
			o.r
		];
		if (!hits(b, B)) return false;
		if (p.small && e.small) return on === under(o, others);
		if (p.small || e.small) {
			const [s, t, T, S] = p.small ? [
				q,
				o,
				e,
				p
			] : [
				o,
				q,
				p,
				e
			];
			if (T.flat) return false;
			if (T.top && holds$1(s, S, t, T)) return false;
			return !T.wall && (p.small ? on === void 0 || on === o : under(s, others) === void 0);
		}
		return !!e.flat === !!p.flat && !!e.wall === !!p.wall;
	});
}
const holds$1 = (s, S, t, T) => corners([
	s.x,
	s.z,
	S.w,
	S.d,
	s.r
]).every(([x, z]) => {
	const dx = x - t.x, dz = z - t.z, c = Math.cos(t.r), k = Math.sin(t.r);
	return Math.abs(dx * c - dz * k) < T.w / 2 + .02 && Math.abs(dx * k + dz * c) < T.d / 2 + .02;
});
function under(q, items) {
	const p = PIECES[q.k];
	let best;
	if (p?.small) for (const o of items) {
		const e = PIECES[o.k];
		if (o !== q && e?.top && holds$1(q, p, o, e) && e.top > (best ? PIECES[best.k].top : 0)) best = o;
	}
	return best;
}
const count = (stats, k) => {
	const e = PIECES[k]?.earn;
	return !e ? 0 : e[0].endsWith(":") ? Object.keys(stats).reduce((a, n) => n.startsWith(e[0]) ? a + (+stats[n] || 0) : a, 0) : +stats[e[0]] || 0;
};
const earned = (stats, k) => !!PIECES[k]?.earn && count(stats, k) >= PIECES[k].earn[1];
// src/regions/pa/trade/save.ts
const num = (v, or = 0, lo = 0, hi = 1e15) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const counts = (v) => {
	const o = {};
	for (const [k, n] of Object.entries(obj(v))) {
		const q = Math.floor(num(n, 0, 0, 9999));
		if (q) o[k] = q;
	}
	return o;
};
function mend(v) {
	const o = obj(v), s = obj(o.shop), h = obj(o.home), fish = {}, best = {}, clean = o.home ? cleanHome({
		...h,
		open: h.open === true,
		items: Array.isArray(h.items) ? h.items.slice(0, THINGS) : []
	}) : null;
	for (const [k, q] of Object.entries(obj(o.fish))) {
		const n = Math.floor(num(obj(q).n)), lb = num(obj(q).lb);
		if (n > 0) fish[k] = {
			n,
			lb
		};
	}
	for (const [k, q] of Object.entries(obj(o.best))) best[k] = num(q);
	const lvl = Math.floor(num(s.lvl, 0, 0, STANDS.length - 1)), { kinds, most } = STANDS[lvl], top = STANDS[STANDS.length - 1].most, store = Object.fromEntries(Object.entries(counts(o.store)).filter(([k]) => Object.hasOwn(GOODS, k)));
	let items = (Array.isArray(s.items) ? s.items : []).map(obj).filter((q, i, L) => Object.hasOwn(GOODS, String(q.k)) && L.findIndex((e) => e.k === q.k) === i).map((q) => ({
		k: q.k,
		n: Math.floor(num(q.n, 0, 0, top)),
		p: Math.round(num(q.p, GOODS[q.k].f, 1, GOODS[q.k].f * 3)),
		c: num(q.c, 0, 0, 1)
	}));
	for (const [i, q] of items.entries()) {
		const over = i < kinds ? q.n - most : q.n;
		if (over > 0) {
			store[q.k] = (store[q.k] ?? 0) + over;
			q.n -= over;
		}
	}
	items = items.slice(0, kinds);
	const look = Array.isArray(s.look) ? s.look : [], log = (Array.isArray(s.log) ? s.log : []).map(obj).filter((q) => Object.hasOwn(GOODS, String(q.k))).slice(0, 12).map((q) => ({
		t: num(q.t),
		k: q.k,
		n: num(q.n),
		p: num(q.p),
		w: Math.floor(num(q.w, 0, 0, 2))
	}));
	const name = (Array.isArray(s.name) ? s.name : [3, 1]).slice(0, 2).map((q) => Math.floor(num(q, 0, 0, 11)));
	while (name.length < 2) name.push(0);
	return {
		fish,
		best,
		rod: Math.floor(num(o.rod, 0, 0, 2)),
		pots: Math.floor(num(o.pots, 0, 0, 3)),
		out: (Array.isArray(o.out) ? o.out : []).map(obj).filter((q) => typeof q.at === "string").slice(0, 3).map((q) => ({
			at: q.at,
			t: num(q.t)
		})),
		store,
		shop: {
			name,
			open: num(s.open),
			seen: num(s.seen),
			items,
			sold: num(s.sold),
			took: num(s.took),
			all: num(s.all),
			spot: Math.floor(num(s.spot, 0, 0, 99)),
			lvl,
			since: num(s.since),
			look: LOOKS.map((n, i) => Math.floor(num(look[i], 0, 0, n - 1))),
			sum: num(s.sum),
			ord: num(s.ord),
			log
		},
		home: clean && clean.unit < UNITS ? {
			...clean,
			until: num(h.until)
		} : null,
		have: counts(o.have)
	};
}
// src/regions/pa/planes/jump.ts
const TARGETS = [
	{
		id: "airport",
		n: "the airport",
		x: -4900,
		z: 100
	},
	{
		id: "lawson",
		n: "Lawson Airpark",
		x: 2400,
		z: 4200
	},
	{
		id: "civic",
		n: "Civic Field",
		x: 812,
		z: 838
	},
	{
		id: "beach",
		n: "Hollywood Beach",
		x: 138,
		z: -160
	},
	{
		id: "ridge",
		n: "Hurricane Ridge",
		x: -5110,
		z: 16430
	}
];
const RINGS = [
	{
		r: 2,
		n: "Dead center",
		cash: 60,
		xp: 40
	},
	{
		r: 6,
		n: "Inner ring",
		cash: 35,
		xp: 25
	},
	{
		r: 12,
		n: "On the target",
		cash: 15,
		xp: 15
	}
];
// src/vehicles/vehicles.ts
function along(e, s, o) {
	const p = e.p;
	for (let i = 0; i + 3 < p.length; i += 2) {
		const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1e-6;
		if (s <= l || i + 5 >= p.length) {
			const t = clamp(s / l, 0, 1);
			o.x = p[i] + dx * t;
			o.z = p[i + 1] + dz * t;
			o.dx = dx / l;
			o.dz = dz / l;
			o.y = e.y ? lerp(e.y[i / 2] ?? e.y[0], e.y[i / 2 + 1] ?? e.y[0], t) : void 0;
			return o;
		}
		s -= l;
	}
	return o;
}
// server/gigs.js
const SPOT = {
	sail: {
		x: -1008.9,
		z: -2517,
		n: "Sail and Paddle Park",
		who: [-1008.4, -2514.6]
	},
	hook: {
		x: 159.1,
		z: -2601,
		n: "Harborview Park, Ediz Hook",
		who: [159.1, -2598.3]
	},
	court: {
		x: -216.6,
		z: 254.5,
		n: "Clallam County Courthouse",
		who: [-214.2, 256]
	},
	veterans: {
		x: -165.1,
		z: 172.1,
		n: "Veterans Memorial Park",
		who: [-162.7, 173.6]
	},
	salmon: {
		x: -279.3,
		z: 36.9,
		n: "Salmonberry Inn",
		who: [-281.7, 35.4]
	},
	otter: {
		x: -165,
		z: -152.4,
		n: "Sea Otter Hotel",
		who: [-167.2, -153.8]
	},
	college: {
		x: 1291.4,
		z: 1956.2,
		n: "Peninsula College",
		who: [1292.4, 1958.8]
	},
	park: {
		x: -3321.7,
		z: 407,
		n: "Lincoln Park",
		who: [-3321, 404.4]
	}
};
const JOBS$1 = {
	pizza: {
		at: [-28.6, -75],
		each: 12,
		km: 14,
		most: 4
	},
	flowers: {
		at: [-99.8, 40.4],
		each: 12,
		km: 14,
		most: 4
	},
	parts: {
		at: [-1362.2, -682.3],
		each: 20,
		km: 14,
		need: "wheels",
		most: 2
	},
	ride: {
		at: [-96.3, -242.9],
		each: 25,
		km: 16,
		need: "car",
		most: 4
	},
	beach: {
		at: [119, -147],
		each: 2,
		km: 0,
		need: "foot",
		most: 4
	}
};
// src/regions/pa/planes/jobs.ts
const AIR = [
	{
		id: "mail",
		n: "Mail flight",
		place: "Port Angeles airport",
		t: "Mail for Lawson Airpark and for the Coast Guard out on the Spit, then home. Land at each and stop. Gentle landings tip better.",
		big: "MAIL PILOT WANTED",
		board: [
			-4612.4,
			144.2,
			2.85
		],
		pay: 170,
		legs: [
			{
				k: "land",
				x: 2352,
				z: 4347,
				n: "Lawson Airpark"
			},
			{
				k: "land",
				x: 1264,
				z: -2548,
				n: "Ediz Hook"
			},
			{
				k: "land",
				x: -5074,
				z: -91,
				n: "the airport"
			}
		]
	},
	{
		id: "tour",
		n: "Sightseeing flight",
		place: "Port Angeles airport",
		t: "One passenger, one camera. Fly through the rings over the Spit, the harbor and the college, then land back at the airport. No diving.",
		big: "TOUR PILOT WANTED",
		board: [
			-4609.6,
			145,
			2.85
		],
		pay: 150,
		legs: [
			{
				k: "ring",
				x: -2830,
				z: -1881,
				h: 190,
				n: "the start of the Spit",
				say: "So the whole harbor is behind this one strip of sand?"
			},
			{
				k: "ring",
				x: 1750,
				z: -2560,
				h: 170,
				n: "the end of the Spit",
				say: "Hello, Coast Guard! Can they see me waving?"
			},
			{
				k: "ring",
				x: 215,
				z: -420,
				h: 150,
				n: "City Pier",
				say: "I had lunch down there! Everything is so small!"
			},
			{
				k: "ring",
				x: 1299,
				z: 1975,
				h: 300,
				n: "Peninsula College",
				say: "Oh, look at those mountains. I need a bigger camera."
			},
			{
				k: "land",
				x: -5074,
				z: -91,
				n: "the airport"
			}
		]
	},
	{
		id: "drop",
		n: "Trail crew supply drop",
		place: "Lawson Airpark",
		t: "Three crates for the trail crews up in the mountains. Fly low over each orange ring and let one go. It ends with the last crate.",
		big: "DROP PILOT WANTED",
		board: [
			2568.4,
			4030,
			.25
		],
		pay: 190,
		legs: [
			{
				k: "drop",
				x: 418,
				z: 9372,
				n: "Heart O’ the Hills"
			},
			{
				k: "drop",
				x: 4405,
				z: 11812,
				n: "Lookout Rock"
			},
			{
				k: "drop",
				x: -5148,
				z: 16509,
				n: "Hurricane Ridge",
				say: "The last one is a mile up, behind higher peaks. Climb before you go.",
				wait: 220
			}
		]
	}
];
const WIDE = 70;
const TALL = 60;
function airKm(j) {
	let d = 0, x = j.board[0], z = j.board[1];
	for (const l of j.legs) {
		d += Math.hypot(l.x - x, l.z - z);
		x = l.x;
		z = l.z;
	}
	return d / 1e3;
}
const shared = (j) => j.id === "drop" ? j.legs : j.legs.slice(0, -1);
// src/regions/pa/races.ts
const RACES = [
	{
		id: "pa-hook",
		n: "The Spit Run",
		t: "From the marina, past the mill and all the way out along Ediz Hook.",
		via: [[-1417, -571], [314, -2600]],
		cut: [40, 100],
		top: 29
	},
	{
		id: "pa-loop",
		n: "Downtown Loop",
		t: "Out on First Street, back on Front Street, the way the one-ways run.",
		via: [
			[-68, 5],
			[877, 589],
			[937, 492],
			[-290, -267],
			[-351, -171],
			[-68, 5]
		],
		cut: [40, 12],
		top: 24
	},
	{
		id: "pa-climb",
		n: "Mountain Road Climb",
		t: "Five miles up Hurricane Ridge Road, all of it uphill.",
		via: [[430, 2215], [1, 8946]],
		cut: [165, 200],
		top: 27
	},
	{
		id: "pa-dash",
		n: "The Spit Dash",
		t: "On foot, down the middle of the Spit with salt water on both sides.",
		via: [[-985, -2478], [285, -2604]],
		cut: [120, 20],
		top: 8,
		foot: true
	}
];
// src/regions/pa/work.ts
const GIGS = [
	{
		id: "pizza",
		...JOBS$1.pizza,
		n: "Pizza delivery",
		place: shopName("Geoduck Pizza"),
		t: "Three houses, three hot pizzas. Hot ones tip better.",
		big: "DRIVERS WANTED",
		board: [
			-30.6,
			-76.2,
			1.04
		],
		hand: "Pizza delivered",
		stops: () => houses(3, [-28.6, -75], 250, 900)
	},
	{
		id: "flowers",
		...JOBS$1.flowers,
		n: "Flower delivery",
		place: shopName("Puffin Flowers"),
		t: "Three bouquets up Lincoln Street and around the corner. Short enough to walk.",
		big: "FLOWERS TO GO",
		board: [
			-101.3,
			39.6,
			1.02
		],
		hand: "Flowers delivered",
		stops: () => [
			SPOT.veterans,
			SPOT.court,
			SPOT.salmon
		]
	},
	{
		id: "parts",
		...JOBS$1.parts,
		n: "Boat parts run",
		place: "Cormorant Marine & RV",
		t: "Two stranded boats out on the Spit. It is a long way around the harbor, so bring wheels.",
		big: "PARTS RUNNER WANTED",
		board: [
			-1364.2,
			-683.4,
			1.09
		],
		hand: "Parts handed over",
		stops: () => [SPOT.sail, SPOT.hook]
	},
	{
		id: "ride",
		...JOBS$1.ride,
		n: "Ride from the ferry",
		place: "Ferry Landing",
		t: "Someone off the boat needs a lift. Needs a car, and every bump comes out of the tip.",
		big: "RIDES WANTED",
		board: [
			-93.8,
			-241.4,
			-2.12
		],
		hand: "Dropped off",
		stops: () => [pick([
			SPOT.court,
			SPOT.college,
			SPOT.park,
			SPOT.salmon
		])]
	},
	{
		id: "beach",
		...JOBS$1.beach,
		n: "Beach cleanup",
		place: "Hollywood Beach",
		t: "Ten bits of litter on the sand. Walk over each to bag it.",
		big: "BEACH CLEANUP",
		board: [
			119,
			-147,
			.6
		],
		hand: "Bagged",
		stops: () => litter(10)
	}
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function house(e) {
	const o = {
		x: 0,
		z: 0,
		dx: 0,
		dz: 0
	};
	along(e, e.l / 2, o);
	const w = e.w / 2, r = [-o.dz, o.dx];
	return {
		x: o.x + r[0] * (w - 2),
		z: o.z + r[1] * (w - 2),
		n: `a house on ${e.n}`,
		who: [o.x + r[0] * (w + 1.5), o.z + r[1] * (w + 1.5)]
	};
}
const quiet = ([x, z], lo, hi, E) => {
	const o = {
		x: 0,
		z: 0,
		dx: 0,
		dz: 0
	};
	return E.filter((e) => {
		if (e.c !== "res" || !e.n || e.l < 40) return false;
		along(e, e.l / 2, o);
		const d = Math.hypot(o.x - x, o.z - z);
		return d > lo && d < hi;
	});
};
function houses(n, [x, z], lo, hi, E = G.veh.car.e) {
	const L = [], C = quiet([x, z], lo, hi, E);
	for (let i = 0; i < 400 && L.length < n && C.length; i++) {
		const s = house(pick(C));
		if (!L.some((q) => q.n === s.n || gap(q, s) < 150)) L.push(s);
	}
	const out = [];
	let at = {
		x,
		z
	};
	while (L.length) {
		L.sort((a, b) => gap(a, at) - gap(b, at));
		at = L[0];
		out.push(L.shift());
	}
	return out;
}
function litter(n, high = (x, z) => G.world.T.at(x, z), lake = G.world?.meta.lake ?? .96) {
	const L = [];
	for (let i = 0; i < 3e3 && L.length < n; i++) {
		const x = 112 + Math.random() * 53, z = -182 + Math.random() * 46, y = high(x, z);
		if (y > lake + .35 && y < lake + 2.7 && !L.some((q) => gap(q, {
			x,
			z
		}) < 6)) L.push({
			x,
			z,
			n: "litter"
		});
	}
	return L;
}
// src/regions/pa/life/life.ts
function roll(a, b) {
	let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
	h = Math.imul(h ^ h >>> 15, 739982445);
	h = Math.imul(h ^ h >>> 12, 695872825);
	return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
// src/regions/pa/trade/sea.ts
const FISH = [
	{
		id: "perch",
		n: "Striped perch",
		lb: [.8, 3],
		usd: 5,
		at: {
			pier: 9,
			beach: 6,
			hook: 3
		},
		pull: .2,
		make: "chowder"
	},
	{
		id: "flounder",
		n: "Starry flounder",
		lb: [1, 8],
		usd: 5,
		at: {
			beach: 9,
			creek: 8,
			pier: 4,
			hook: 3
		},
		pull: .35,
		make: "chowder"
	},
	{
		id: "greenling",
		n: "Kelp greenling",
		lb: [1, 4],
		usd: 6,
		at: {
			hook: 8,
			pier: 5
		},
		pull: .3,
		make: "chowder"
	},
	{
		id: "herring",
		n: "Pacific herring",
		lb: [.2, .5],
		usd: 4,
		at: {
			pier: 6,
			creek: 3
		},
		pull: .05,
		make: "chowder"
	},
	{
		id: "cabezon",
		n: "Cabezon",
		lb: [3, 14],
		usd: 6,
		at: {
			hook: 3,
			pier: 1.5
		},
		pull: .6,
		make: "chowder"
	},
	{
		id: "lingcod",
		n: "Lingcod",
		lb: [6, 32],
		usd: 7,
		at: {
			hook: 1.6,
			pier: .5
		},
		pull: .85,
		make: "chowder"
	},
	{
		id: "squid",
		n: "Market squid",
		lb: [.2, .6],
		usd: 8,
		at: { pier: 12 },
		in: [
			10,
			11,
			12,
			1,
			2
		],
		night: true,
		pull: .05,
		make: "chowder"
	},
	{
		id: "pink",
		n: "Pink salmon",
		lb: [3, 6],
		usd: 7,
		at: {
			beach: 6,
			hook: 7,
			creek: 4,
			pier: 4
		},
		in: [
			7,
			8,
			9
		],
		pull: .5,
		make: "smoked"
	},
	{
		id: "coho",
		n: "Coho salmon",
		lb: [5, 13],
		usd: 10,
		at: {
			hook: 5,
			creek: 5,
			beach: 4,
			pier: 2.5
		},
		in: [
			8,
			9,
			10,
			11
		],
		pull: .7,
		make: "smoked"
	},
	{
		id: "chinook",
		n: "Chinook salmon",
		lb: [8, 34],
		usd: 12,
		at: {
			hook: 2.2,
			pier: .9,
			beach: .8
		},
		in: [
			12,
			1,
			2,
			3,
			4,
			7,
			8
		],
		pull: .95,
		make: "smoked"
	},
	{
		id: "sculpin",
		n: "Staghorn sculpin",
		lb: [.2, .8],
		usd: 0,
		at: {
			pier: 3,
			beach: 4,
			creek: 6
		},
		pull: .1,
		back: "All head and spikes. It looked at you like you owed it money, and went back."
	},
	{
		id: "dogfish",
		n: "Spiny dogfish",
		lb: [4, 12],
		usd: 0,
		at: {
			hook: 2,
			pier: 1.5
		},
		pull: .65,
		back: "A small shark with a big opinion. Back it goes."
	},
	{
		id: "rockfish",
		n: "Copper rockfish",
		lb: [1, 5],
		usd: 0,
		at: {
			hook: 2.5,
			pier: 1
		},
		pull: .4,
		back: "Rockfish grow slowly and live for decades. You let it go."
	},
	{
		id: "boot",
		n: "One rubber boot",
		lb: [2, 4],
		usd: 0,
		at: {
			pier: 1,
			beach: 1,
			creek: 1.5,
			hook: .6
		},
		pull: .02,
		back: "Left foot. Somewhere out there is the right one."
	}
];
const CRABS = [{
	id: "dungeness",
	n: "Dungeness crab",
	lb: [1.6, 3.2],
	usd: 9,
	at: {},
	pull: 0,
	make: "cakes"
}, {
	id: "redrock",
	n: "Red rock crab",
	lb: [1, 1.9],
	usd: 5,
	at: {},
	pull: 0,
	make: "cakes"
}];
const ALL = [...FISH, ...CRABS];
const kind$1 = (id) => ALL.find((f) => f.id === id);
const SPOTS = [
	{
		id: "pier",
		n: "City Pier",
		w: "pier",
		x: 194.3,
		z: -241.5,
		yaw: 1.6
	},
	{
		id: "holly",
		n: "Hollywood Beach",
		w: "beach",
		x: 173,
		z: -182,
		yaw: 2
	},
	{
		id: "pebble",
		n: "Pebble Beach Park",
		w: "beach",
		x: -318,
		z: -415.3,
		yaw: 2.8
	},
	{
		id: "creek",
		n: "Valley Creek Estuary",
		w: "creek",
		x: -506,
		z: -481.5,
		yaw: 2.5
	},
	{
		id: "sail",
		n: "Sail and Paddle Park",
		w: "hook",
		x: -997.1,
		z: -2490.7,
		yaw: .4
	},
	{
		id: "hook",
		n: "Harborview Park, Ediz Hook",
		w: "hook",
		x: 153.3,
		z: -2571.7,
		yaw: 0
	}
];
const RUNS = [];
const RODS = [
	{
		n: "Borrowed rod",
		usd: 0,
		luck: 1,
		hold: 1
	},
	{
		n: "Good spinning rod",
		usd: 180,
		luck: 1.5,
		hold: .82
	},
	{
		n: "Salmon rod",
		usd: 650,
		luck: 2.2,
		hold: .66
	}
];
const STRAY = .08;
function chances(w, t, rod = 0) {
	const L = FISH.filter((f) => f.at[w]).map((f) => [f, f.at[w] * (f.in && !f.in.includes(t.month) ? STRAY : 1) * (f.night && !t.night ? STRAY : 1) * (f.pull > .45 && f.usd ? RODS[rod].luck : 1) * RUNS.reduce((a, r) => a * r(f.id), 1)]), s = L.reduce((a, q) => a + q[1], 0);
	return L.map(([f, k]) => [f, k / s]);
}
function bite(w, t, rod = 0, r = Math.random()) {
	const L = chances(w, t, rod);
	for (const [f, k] of L) if ((r -= k) < 0) return f;
	return L[L.length - 1][0];
}
const weigh = (f, r = Math.random()) => Math.max(.1, Math.round((f.lb[0] + (f.lb[1] - f.lb[0]) * r ** 2.2) * 10) / 10);
const wanted = (day) => {
	const L = ALL.filter((f) => f.usd && !f.in);
	return L[Math.floor(roll(day, 700) * L.length)].id;
};
const price = (id, day) => {
	const i = ALL.findIndex((f) => f.id === id), f = ALL[i];
	return f ? Math.round(f.usd * (.8 + roll(day, 710 + i) * .45) * (wanted(day) === id ? 1.5 : 1) * 100) / 100 : 0;
};
const POT = {
	usd: 45,
	bait: 4,
	own: 3,
	least: 10,
	full: 6
};
function potPlace(at) {
	const m = /^sea:(-?\d{1,5}),(-?\d{1,5})$/.exec(at);
	return m ? [+m[1], +m[2]] : null;
}
const holds = (depth) => 6 + Math.round(Math.max(0, Math.min(1, (depth - 2) / 2.8)) * 4);
const SEA_POT = {
	least: 2,
	reach: 4.2,
	apart: 15
};
function haul(min, seed, full = POT.full) {
	if (min < POT.least) return [];
	const most = full * (.6 + .4 * roll(seed, 1)), n = Math.max(1, Math.round(most * (1 - Math.exp(-min / 75))));
	return Array.from({ length: n }, (_, i) => {
		const f = CRABS[roll(seed, 10 + i) < .62 ? 0 : 1];
		return {
			f,
			lb: weigh(f, roll(seed, 30 + i))
		};
	});
}
const makes = (id, lb) => {
	const g = kind$1(id)?.make;
	return g ? [g, Math.floor(lb * (g === "smoked" ? 1 : .85))] : null;
};
const hooked = (f, lb, rod) => ({
	d: 1,
	t: .35,
	slack: 0,
	time: 0,
	pull: Math.min(1, f.pull * (.75 + .3 * lb / f.lb[1])),
	hold: RODS[rod].hold
});
const KEEPS = .75;
const refund = (s, now) => s.lvl ? Math.round(STANDS[s.lvl].usd * (now - s.since < 36e5 ? 1 : KEEPS)) : 0;
function trim(s, store) {
	const L = STANDS[s.lvl], back = (k, n) => {
		if (n > 0) store[k] = (store[k] ?? 0) + n;
	};
	for (const q of s.items.splice(L.kinds)) back(q.k, q.n);
	for (const q of s.items) if (q.n > L.most) {
		back(q.k, q.n - L.most);
		q.n = L.most;
	}
}
function grow(s, now) {
	s.lvl++;
	s.since = now;
}
function shrink(s, store) {
	s.lvl--;
	s.since = 0;
	if (!s.lvl) s.open = 0;
	trim(s, store);
}
const STARS = [
	50,
	200,
	600,
	1500,
	4e3
];
function order(day, lvl) {
	if (!lvl) return null;
	const L = IDS.filter((k) => GOODS[k].w && !GOODS[k].home && (GOODS[k].lvl ?? 0) <= lvl), k = L[Math.floor(roll(day, 860 + lvl) * L.length)], n = [
		0,
		6,
		12,
		18
	][lvl] + Math.floor(roll(day, 870 + lvl) * 6);
	return {
		k,
		n,
		usd: Math.round(n * GOODS[k].f * 1.5)
	};
}
function fulfil(s, store, day) {
	const o = s.ord === day ? null : order(day, s.lvl), q = o && s.items.find((e) => e.k === o.k);
	if (!o || (store[o.k] ?? 0) + (q?.n ?? 0) < o.n) return null;
	const a = Math.min(o.n, store[o.k] ?? 0), left = (store[o.k] ?? 0) - a;
	if (left) store[o.k] = left;
	else delete store[o.k];
	if (q) q.n -= o.n - a;
	s.ord = day;
	s.all += o.n;
	s.sum += o.usd;
	return o;
}
function book(s, now, k, n, p, who) {
	const e = s.log.find((q) => q.k === k && q.p === p && q.w === who && now - q.t < 36e5);
	if (e) {
		e.n += n;
		return;
	}
	s.log.unshift({
		t: now,
		k,
		n,
		p,
		w: who
	});
	s.log.length = Math.min(12, s.log.length);
}
// src/regions/pa/trade/shop.ts
const FEE = 20;
const STAY$1 = 288e5;
const RATE = .12;
const RATE_HOME = .03;
const TEND = 2;
const stars = (s) => STARS.filter((n) => s.all >= n).length;
const PULL = .04;
const IDS = Object.keys(GOODS);
const rate = (k, p, day) => (GOODS[k].home ? RATE_HOME : RATE) * (.7 + .6 * roll(day, 800 + IDS.indexOf(k))) * Math.min(3, (GOODS[k].f / p) ** 2.5);
function sell(s, now, day, boost = 1) {
	if (!s.open) return [];
	if (s.open > now + 6e4) s.open = s.seen = now;
	const min = Math.max(0, Math.min(now, s.lvl ? 1e400 : s.open + STAY$1) - s.seen) / 6e4, more = boost * (1 + PULL * stars(s)), out = [];
	s.seen = Math.max(s.seen, now);
	for (const q of s.items) {
		if (!q.n) {
			q.c = 0;
			continue;
		}
		q.c += rate(q.k, q.p, day) * more * min;
		const n = Math.min(q.n, Math.floor(q.c));
		q.c -= Math.floor(q.c);
		if (n) {
			q.n -= n;
			s.sold += n;
			s.took += n * q.p;
			s.all += n;
			s.sum += n * q.p;
			book(s, now, q.k, n, q.p, 0);
			out.push({
				k: q.k,
				n,
				p: q.p
			});
		}
	}
	return out;
}
const over = (s, now) => !!s.open && !s.lvl && now >= s.open + 288e5;
// src/regions/pa/trade/pier.ts
const BUYER = [181, -257], [SX, SZ] = TABLES[0];
const crate = (k) => GOODS[k].home ? 3 : 10;
// src/regions/pa/trade/homes.ts
const WEEK = 6048e5;
// src/regions/pa/life/skills.ts
const SKILLS = [
	{
		id: "foot",
		n: "Walking",
		how: "Walk and run around town",
		by: { foot: .1 }
	},
	{
		id: "ride",
		n: "Small wheels",
		how: "Ride boards, scooters and bikes",
		by: { ride: 1 / 16 }
	},
	{
		id: "drive",
		n: "Driving",
		how: "Drive anything with an engine",
		by: { drive: 1 / 32 }
	},
	{
		id: "photo",
		n: "Photography",
		how: "Take photos in different spots",
		by: { photo: 25 }
	},
	{
		id: "wild",
		n: "Naturalist",
		how: "Fill the Field Guide",
		by: { wild: 25 }
	},
	{
		id: "pals",
		n: "Good company",
		how: "Spend time near other players or at get-togethers",
		by: { pals: .5 }
	},
	{
		id: "fish",
		n: "Fishing",
		how: "Catch fish and crab",
		by: { fish: 12 }
	},
	{
		id: "beach",
		n: "Beachcombing",
		how: "Pick things up on the beaches. Better finds as you learn",
		by: { find: 30 }
	}
];
const STEPS = Array.from({ length: 50 }, (_, i) => Math.round(40 * i ** 2.1));
const levelAt = (pts) => {
	let l = 1;
	while (l < 50 && pts >= STEPS[l]) l++;
	return l;
};
const pay$1 = (l) => ({
	cash: 10 * l,
	xp: 8 + 2 * l
});
const PARTIES = [
	{
		id: "beach",
		n: "Beach bonfire",
		where: "Hollywood Beach",
		x: 133,
		z: -156,
		c: [
			"#ffd27a",
			"#ffb347",
			"#fff0c8"
		]
	},
	{
		id: "veterans",
		n: "Lawn evening",
		where: "Veterans Memorial Park",
		x: -160,
		z: 187,
		c: [
			"#ff8a8a",
			"#ffffff",
			"#8ab4ff"
		]
	},
	{
		id: "west",
		n: "Stone-skipping social",
		where: "Pebble Beach Park",
		x: -343,
		z: -377,
		c: [
			"#7fe0d0",
			"#ffe6a0",
			"#9fc4ff"
		]
	},
	{
		id: "dream",
		n: "Neighborhood night",
		where: "Dream Playground",
		x: 697,
		z: 804,
		c: [
			"#ff9ad5",
			"#9affb0",
			"#ffe27a",
			"#8fd0ff"
		]
	},
	{
		id: "sail",
		n: "Harbor watch",
		where: "Sail and Paddle Park",
		x: -1006,
		z: -2507,
		c: [
			"#bfe3ff",
			"#ffffff",
			"#ffe6a0"
		]
	}
];
const HOUR = 36e5;
const LONG = 9e5;
const STAY = 120;
const PAY$1 = 50;
const XP$1 = 40;
const NEAR = 22;
function slot(ms) {
	let no = Math.floor(ms / HOUR);
	if (ms - no * HOUR >= 9e5) no++;
	const from = no * HOUR;
	return {
		no,
		p: PARTIES[no % PARTIES.length],
		from,
		to: from + LONG,
		on: ms >= from
	};
}
// src/regions/pa/life/today.ts
const mi = (m) => {
	const q = Math.round(m / 1609.34 * 10) / 10;
	return `${q} mile${q === 1 ? "" : "s"}`;
};
const short = (m) => (m / 1609.34).toFixed(1);
const JOBS = [
	{
		id: "foot",
		k: "foot",
		sizes: [
			805,
			1207,
			1609
		],
		t: (n) => `Walk ${mi(n)}`,
		part: short
	},
	{
		id: "ride",
		k: "ride",
		sizes: [
			1609,
			2414,
			3219
		],
		t: (n) => `Ride ${mi(n)} on a board, scooter or bike`,
		part: short
	},
	{
		id: "drive",
		k: "drive",
		sizes: [
			3219,
			4828,
			6437
		],
		t: (n) => `Drive ${mi(n)}`,
		part: short
	},
	{
		id: "photo",
		k: "photo",
		sizes: [
			2,
			3,
			4
		],
		t: (n) => `Take ${n} photos in different spots`,
		part: (n) => String(Math.floor(n))
	},
	{
		id: "fish",
		k: "fish",
		sizes: [
			2,
			3,
			4
		],
		t: (n) => `Catch ${n} fish or crabs`,
		part: (n) => String(Math.floor(n))
	},
	{
		id: "wild",
		k: "wild",
		sizes: [
			2,
			3,
			4
		],
		t: (n) => `Log ${n} things in the Field Guide`,
		part: (n) => String(Math.floor(n))
	},
	{
		id: "find",
		k: "find",
		sizes: [
			2,
			3,
			4
		],
		t: (n) => `Pick up ${n} things on the beach`,
		part: (n) => String(Math.floor(n))
	}
];
const EACH = {
	cash: 40,
	xp: 30
};
const STAMPS = 7;
const CARD = 500;
function draw(day) {
	const L = JOBS.map((j, i) => ({
		j,
		r: roll(day, i + 1)
	})).sort((a, b) => a.r - b.r).map(({ j }, i) => {
		const n = j.sizes[Math.floor(roll(day, i + 40) * j.sizes.length)];
		return {
			t: j.t(n),
			need: n,
			k: j.k,
			part: j.part
		};
	});
	const S = (REGION.stops ?? []).slice(1);
	if (S.length) {
		const at = S[Math.floor(roll(day, 90) * S.length)];
		L.splice(Math.floor(roll(day, 91) * 3), 0, {
			t: `Drop by ${at.n}`,
			need: 1,
			at,
			part: (n) => String(n)
		});
	}
	return L.slice(0, 4);
}
// src/regions/pa/life/finds.ts
const KINDS = [
	{
		id: "green",
		n: "Green sea glass",
		r: 0,
		s: "glass",
		c: "#4fae7a",
		t: "A bottle once. The sea took the edges off."
	},
	{
		id: "white",
		n: "Frosted sea glass",
		r: 0,
		s: "glass",
		c: "#dfeeed",
		t: "The color of fog over the harbor."
	},
	{
		id: "brown",
		n: "Amber sea glass",
		r: 0,
		s: "glass",
		c: "#a8672a",
		t: "Warm brown, smooth all over."
	},
	{
		id: "skip",
		n: "Skipping stone",
		r: 0,
		s: "disc",
		c: "#6d7478",
		t: "Flat, round, and good for at least six."
	},
	{
		id: "clam",
		n: "Clam shell",
		r: 0,
		s: "shell",
		c: "#e8dcc4",
		t: "A gull has been here before you."
	},
	{
		id: "mussel",
		n: "Mussel shell",
		r: 0,
		s: "shell",
		c: "#33406b",
		t: "Plain outside, pearly inside."
	},
	{
		id: "blue",
		n: "Blue sea glass",
		r: 1,
		s: "glass",
		c: "#2f63c4",
		t: "Hard to find, and hard to leave behind."
	},
	{
		id: "agate",
		n: "Agate",
		r: 1,
		s: "stone",
		c: "#e0a35c",
		t: "Hold it up to the sun and it glows."
	},
	{
		id: "jasper",
		n: "Red jasper",
		r: 1,
		s: "stone",
		c: "#a8362c",
		t: "Looks best wet."
	},
	{
		id: "whelk",
		n: "Whelk shell",
		r: 1,
		s: "shell",
		c: "#c99a72",
		t: "You can hear the strait in it. Or your own ear."
	},
	{
		id: "dollar",
		n: "Sand dollar",
		r: 1,
		s: "disc",
		c: "#efe9da",
		t: "The only dollar the sea ever gives back."
	},
	{
		id: "buoy",
		n: "Net float",
		r: 1,
		s: "float",
		c: "#e2622b",
		t: "Got away from a fishing boat."
	},
	{
		id: "red",
		n: "Red sea glass",
		r: 2,
		s: "glass",
		c: "#d0232b",
		t: "The rarest color on the beach."
	},
	{
		id: "globe",
		n: "Glass fishing float",
		r: 2,
		s: "float",
		c: "#7fd3c2",
		t: "It crossed a whole ocean to get here."
	},
	{
		id: "letter",
		n: "Message in a bottle",
		r: 2,
		s: "bottle",
		c: "#8fcf9a",
		t: "It says: \"If you found this, the current works.\""
	},
	{
		id: "lamp",
		n: "Ship’s lantern",
		r: 2,
		s: "lantern",
		c: "#c79a3a",
		t: "Brass, dented, and older than the pier."
	}
];
const PAY = [
	5,
	20,
	80
];
const XP = [
	4,
	12,
	40
];
const SET = 750;
const BEACHES = [
	{
		n: "Hollywood Beach",
		x: 156,
		z: -148,
		at: [
			168,
			-132,
			156,
			-148,
			176,
			-124,
			148,
			-160,
			184,
			-112,
			144,
			-172
		]
	},
	{
		n: "Pebble Beach and the estuary",
		x: -452,
		z: -416,
		at: [
			-440,
			-440,
			-528,
			-448,
			-548,
			-436,
			-444,
			-424,
			-520,
			-476,
			-452,
			-416,
			-468,
			-412,
			-560,
			-428,
			-520,
			-456,
			-576,
			-408,
			-316,
			-388
		]
	},
	{
		n: "Ediz Hook",
		x: -180,
		z: -2576,
		at: [
			172,
			-2568,
			-140,
			-2648,
			-1412,
			-2392,
			-120,
			-2580,
			-1032,
			-2488,
			-908,
			-2524,
			-324,
			-2588,
			-180,
			-2576,
			-24,
			-2580,
			112,
			-2576,
			-1320,
			-2424,
			-1140,
			-2476,
			-240,
			-2588,
			-836,
			-2544,
			-448,
			-2600,
			-772,
			-2556,
			-528,
			-2596,
			-1204,
			-2456
		]
	},
	{
		n: "The waterfront trail",
		x: 1936,
		z: 144,
		at: [
			1936,
			144,
			3124,
			416,
			1880,
			104,
			2584,
			484,
			2364,
			412,
			2444,
			440,
			2228,
			348,
			2516,
			464,
			2140,
			304,
			2284,
			372,
			1820,
			76,
			2004,
			220,
			2076,
			272,
			1648,
			52,
			1412,
			228,
			2644,
			492,
			1304,
			252,
			1476,
			204
		]
	}
];
function draw$1(day) {
	return BEACHES.flatMap((B, b) => Array.from({ length: B.at.length / 2 }, (_, i) => i).sort((p, q) => roll(day, 300 + b * 50 + p) - roll(day, 300 + b * 50 + q)).slice(0, 3).map((s, k) => ({
		i: b * 3 + k,
		b,
		x: B.at[s * 2],
		z: B.at[s * 2 + 1]
	})));
}
function kind(day, i, l) {
	const r = roll(day, 500 + i), t = r < .028 + l * .002 ? 2 : r < .26 + l * .006 ? 1 : 0, L = KINDS.filter((k) => k.r === t);
	return L[Math.floor(roll(day, 600 + i) * L.length)];
}
// src/regions/pa/places.ts
const SEA = ["#9fd0e8", "#1f5d7a"];
const WOOD = ["#cfe3c8", "#2f5a3a"];
const TOWN = ["#f3d9a8", "#8a4b2f"];
const SIGHTS = [
	{
		id: "gateway",
		n: "Gateway Transit Center",
		x: -45,
		z: -150,
		t: "Where every bus in town starts, and where you got off yours.",
		c: TOWN
	},
	{
		id: "ferry",
		n: "Ferry Landing",
		x: -93,
		z: -243,
		see: [
			-20,
			-350,
			120
		],
		t: "Cars and people sail from here to Victoria, across the strait in Canada.",
		c: SEA
	},
	{
		id: "pier",
		n: "City Pier",
		x: 165,
		z: -262,
		see: [
			170,
			-270,
			70
		],
		t: "Look north for ships and south for snow.",
		c: SEA
	},
	{
		id: "beach",
		n: "Hollywood Beach",
		x: 134,
		z: -158,
		t: "A small sandy beach right beside downtown. No movie stars so far.",
		c: SEA
	},
	{
		id: "fountain",
		n: "Conrad Dyar Memorial Fountain",
		x: -205,
		z: -68,
		see: [
			-214,
			-63,
			35
		],
		t: "The fountain at the foot of the big stairs from downtown up to the bluff.",
		c: TOWN
	},
	{
		id: "james",
		n: "James Viewpoint",
		x: -405,
		z: -88,
		t: "All of downtown at your feet, and the harbor behind it.",
		c: SEA
	},
	{
		id: "haynes",
		n: "Haynes Viewpoint",
		x: 258,
		z: 58,
		t: "A pull-out on Front Street with the best harbor view you can have from a parked car.",
		c: SEA
	},
	{
		id: "westend",
		n: "Pebble Beach Park",
		x: -340,
		z: -365,
		t: "Small pebble beaches on the downtown waterfront, just right for skipping stones.",
		c: SEA
	},
	{
		id: "estuary",
		n: "Valley Creek Estuary Park",
		x: -555,
		z: -435,
		t: "Where Valley Creek meets the harbor. Herons get here first.",
		c: WOOD
	},
	{
		id: "veterans",
		n: "Veterans Memorial Park",
		x: -143,
		z: 186,
		t: "A quiet lawn on Lincoln Street, with a bell.",
		c: WOOD
	},
	{
		id: "court",
		n: "Clallam County Courthouse",
		x: -211,
		z: 258,
		see: [
			-160,
			265,
			80
		],
		t: "The brick courthouse of 1914. Its tower clock is older than the building.",
		c: TOWN
	},
	{
		id: "francis",
		n: "9/11 Memorial Waterfront Park",
		x: 950,
		z: 195,
		t: "A stretch of the waterfront trail to stop and remember.",
		c: SEA
	},
	{
		id: "dream",
		n: "Dream Playground",
		x: 699,
		z: 803,
		t: "Neighbors built this playground themselves. More than once.",
		c: TOWN
	},
	{
		id: "woods",
		n: "Webster’s Woods",
		x: 948,
		z: 1511,
		t: "An art museum with trees instead of walls. Look up, look down, look behind you.",
		c: WOOD
	},
	{
		id: "college",
		n: "Peninsula College",
		x: 1299,
		z: 1975,
		t: "The college on the hill, with the mountains for a back fence.",
		c: WOOD
	},
	{
		id: "lincoln",
		n: "Lincoln Park",
		x: -3299,
		z: 330,
		t: "Big trees on the west side of town, next to the fairgrounds.",
		c: WOOD
	},
	{
		id: "crown",
		n: "Crown Park",
		x: -3144,
		z: -1525,
		t: "The edge of the bluff over the mill, with ships passing below.",
		c: SEA
	},
	{
		id: "sail",
		n: "Sail and Paddle Park",
		x: -1005,
		z: -2500,
		t: "Halfway out Ediz Hook, which everybody here calls the Spit. The town looks small from here, and the mountains do not.",
		c: SEA
	},
	{
		id: "hook",
		n: "Harborview Park, Ediz Hook",
		x: 159,
		z: -2596,
		t: "Nearly the end of the long sand spit that makes the harbor a harbor.",
		c: SEA
	},
	{
		id: "ridge",
		n: "Hurricane Ridge",
		x: -5148,
		z: 16509,
		see: [
			-5148,
			16509,
			160
		],
		t: "Up in the clouds at the end of a long, long road. Mind the deer.",
		c: ["#bcdcf2", "#e9eff3"]
	}
];
const BONUS = 750;
// src/regions/pa/nature/trails.ts
const posts = (h) => Math.max(5, Math.min(30, Math.round(h.len / 45) + 1));
HIKES.flatMap((h) => {
	const n = posts(h);
	return Array.from({ length: n }, (_, i) => {
		const q = along$1(h.p, h.len * i / (n - 1));
		return {
			h,
			i,
			x: q.x,
			z: q.z,
			sx: q.x - q.uz * 1.5,
			sz: q.z + q.ux * 1.5
		};
	});
});
const pay = (h) => Math.round((40 + h.len * (h.hard === "Hard" ? .09 : .05)) / 5) * 5;
// src/regions/pa/eggs/list.ts
const POOL = {
	x: 110.6,
	z: -70.6,
	y: 5.27
};
const GRATE = {
	x: -130,
	z: -158.2
};
const TROLL = {
	x: -1064,
	z: 317,
	yaw: 2.58
};
const PHONE = {
	hike: "forest",
	s: 900,
	off: -13
};
const SNOWMAN = {
	hike: "high",
	s: 500,
	off: 5
};
const GNOME = [
	{
		x: 716,
		z: 818,
		card: "“Gone to see the art. They hang it on trees there. Back never.”"
	},
	{
		x: 952,
		z: 1506,
		card: "“Off to the far end of the Hook to watch the ships. Packed a sandwich.”"
	},
	{
		x: 166,
		z: -2590,
		card: "“Too much sea. Gone up to walk the rim of the ridge. Mind the deer.”"
	},
	{
		x: -4832.6,
		z: 16328.2,
		card: "“You followed me the whole way. Nobody has ever followed me. Thank you.”"
	}
];
const TALL$1 = [
	{
		x: -27,
		z: 8968
	},
	{
		x: -220,
		z: 5582
	},
	{
		x: 708,
		z: 6996
	}
];
const MAIL = {
	x: 2750,
	z: -2950
};
const CHAIR = {
	x: -500,
	y: 640,
	z: -1100
};
const COURT = {
	x: -160,
	z: 265,
	r: 170
};
// src/regions/pa/eggs/where.ts
const spotOn = (q) => {
	const p = along$1(HIKES.find((k) => k.id === q.hike).p, q.s);
	return {
		x: p.x - p.uz * q.off,
		z: p.z + p.ux * q.off,
		yaw: Math.atan2(p.uz * Math.sign(q.off), -p.ux * Math.sign(q.off))
	};
};
const by = (r, ...L) => L.map((q) => [
	q.x,
	q.z,
	r
]);
const EGG_AT = {
	duck: by(40, POOL),
	knock: by(30, GRATE),
	troll: by(40, TROLL),
	phone: by(40, spotOn(PHONE)),
	gnome: by(40, GNOME.at(-1)),
	tall: by(150, ...TALL$1),
	mail: by(80, MAIL),
	chair: by(400, CHAIR),
	bell: by(COURT.r * 1.4 + 60, COURT),
	snowman: by(140, spotOn(SNOWMAN)),
	serpent: by(700, ...[
		-600,
		-150,
		300,
		750,
		1200
	].map((x) => ({
		x,
		z: -2950
	})))
};
const EGG_WATER = 60;
// src/regions/pa/nature/roosts.ts
const ROOSTS = {
	harlequin: [[240, -2643], [-1797, -2367]],
	bufflehead: [[-525, -489], [-888, -2526]],
	scoter: [[1932, 141], [150, -162]],
	guillemot: [[
		214,
		-262,
		1
	], [-997, -2478]],
	cormorant: [[-318, -418], [
		226,
		-250,
		1
	]],
	oyster: [[240, -2643], [-1797, -2367]],
	dunlin: [[166, -146], [-2830, -1881]],
	goose: [[-3299, 330], [-500, -455]],
	kingfisher: [[-525, -489], [1932, 141]],
	jay: [GLADES.jay, [-3640, 262]],
	thrush: [GLADES.thrush, GLADES.deep],
	owl: [GLADES.owl, [-3650, 262]],
	camp: [GLADES.camp, GLADES.rim],
	grouse: [GLADES.hill, GLADES.high],
	raven: [GLADES.raven, GLADES.top]
};
export { AIR, TALL as AIR_TALL, WIDE as AIR_WIDE, ALL as ALL_FISH, BACK, BUYER, CARD, DYES, EACH, EGG_AT, EGG_WATER, FEE, KINDS as FIND_KINDS, PAY as FIND_PAY, SET as FIND_SET, XP as FIND_XP, FLOORS, FOREVER, NEAR as GATHER_NEAR, PAY$1 as GATHER_PAY, STAY as GATHER_STAY, XP$1 as GATHER_XP, GIGS, HIKES, HOMES, TARGETS as JUMPS, RINGS as JUMP_RINGS, PAY$2 as PAY, PETS, PIECES, POT, RACES, RESPRAY, RODS, ROOSTS, SEA_POT, SHOP, SIGHTS, BONUS as SIGHTS_BONUS, SKILLS, SPOTS, STAMPS, START_MONEY, STAY$1 as STAY, TEND, WALLS, WEEK, XP$2 as XP, airKm, shared as airStops, bite, crate, earned, draw as errands, kind as findKind, draw$1 as findsOn, fits, frame, fulfil, slot as gathering, grow, haul, pay as hikePay, holds, hooked, kind$1 as kind, levelAt, levelOf, book as line, makes, mend, order, over, owns, potPlace, price, realClock, refund, rests, roll, sell, shrink, pay$1 as skillPay, stars, weigh };
