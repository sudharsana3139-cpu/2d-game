"use strict";

const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const PLAYER_WIDTH = 42;
const PLAYER_HEIGHT = 86;
const PLAYER_GRAVITY = 1500;
const PLAYER_SPEED = 270;
const PLAYER_JUMP_SPEED = 590;
const PLAYER_SPAWN_X = 240;
const PLAYER_SPAWN_Y = 486 - PLAYER_HEIGHT;
const MIN_TEMPERATURE = 10;
const MAX_TEMPERATURE = 100;
const HEATING_RATE = 28;
const COOLING_RATE = 24;
const BEND_PER_TEMPERATURE_DEGREE = 1.15;
const MAX_BEND_ANGLE = 45;
const LATCH_TEMPERATURE_TOLERANCE = 2.5;
const LATCH_ANGLE_TOLERANCE = 2.5;
const COUNTERWEIGHT_FAILURE_LIMIT = 3;
const WIND_GUST_INTERVAL = 8;
const WIND_GUST_DURATION = 2.4;

const requestedLevel =
  new URLSearchParams(window.location.search).get("level");
let activeLevel = requestedLevel === "2" ? 2 : 1;

document.title =
  activeLevel === 2
    ? "Level 2 - Stone Counterweights"
    : "Level 1 - Beginner Garden";

const levelOne = {
  name: "BEGINNER GARDEN",
  objective: "Learn temperature, bending, and circuit control.",
  completed: false,
  stage: 0,
  nextLatchIndex: 0,
};

const levelTwo = {
  name: "STONE COUNTERWEIGHTS",
  failed: false,
  completed: false,
  nextLatchIndex: 0,
  stage: 0,
  timeRemaining: 25,
  failureReason: "",
  exitSwitchActive: false,
  exitGate: {
    x: 1170,
    y: 390,
    width: 28,
    height: 96,
    open: false,
  },
  exitSwitch: {
    x: 1110,
    y: 430,
    width: 42,
    height: 54,
  },
};

const interfaceState = {
  state: requestedLevel ? "playing" : "menu",
  previousState: "menu",
  paused: false,
  pauseButton: { x: 1078, y: 26, width: 76, height: 38 },
  restartButton: { x: 1164, y: 26, width: 86, height: 38 },
};

const menuButtons = {
  play: { x: 480, y: 365, width: 320, height: 54 },
  levels: { x: 480, y: 435, width: 320, height: 54 },
  levelOne: { x: 390, y: 410, width: 220, height: 58 },
  levelTwo: { x: 670, y: 410, width: 220, height: 58 },
  back: { x: 520, y: 510, width: 240, height: 54 },
  endRestart: { x: 420, y: 455, width: 210, height: 54 },
  endMenu: { x: 650, y: 455, width: 210, height: 54 },
};

const levelTwoAssembly = {
  x: 340,
  y: 240,
  width: 390,
  height: 225,
  selectedStrip: 0,
  bridgeActive: false,
  strips: [
    {
      name: "JADE",
      temperature: 18,
      referenceTemperature: 18,
      angleOffset: 0,
      bend: 0,
      targetBend: 0,
      color: "#73b891",
    },
    {
      name: "EMBER",
      temperature: 20,
      referenceTemperature: 20,
      angleOffset: 0,
      bend: 0,
      targetBend: 0,
      color: "#c88445",
    },
    {
      name: "SUN",
      temperature: 22,
      referenceTemperature: 22,
      angleOffset: 0,
      bend: 0,
      targetBend: 0,
      color: "#e2c470",
    },
  ],
};

const levelTwoLatches = [
  {
    name: "ROOT",
    stripIndex: 0,
    targetTemperature: 33,
    targetAngle: -20,
    activated: false,
    feedback: 0,
    requiredTokens: 0,
  },
  {
    name: "FORGE",
    stripIndex: 1,
    targetTemperature: 50,
    targetAngle: 0,
    activated: false,
    feedback: 0,
    requiredTokens: 1,
  },
  {
    name: "SUN",
    stripIndex: 2,
    targetTemperature: 57,
    targetAngle: 20,
    activated: false,
    feedback: 0,
    requiredTokens: 2,
  },
  {
    name: "CROWN",
    stripIndex: 0,
    targetTemperature: 65,
    targetAngle: 35,
    activated: false,
    feedback: 0,
    requiredTokens: 2,
  },
];

const levelTwoPlatforms = [
  { x: 575, y: 430, width: 75, height: 18 },
  { x: 680, y: 370, width: 90, height: 18 },
  { x: 805, y: 310, width: 95, height: 18 },
  { x: 940, y: 255, width: 95, height: 18 },
  { x: 1080, y: 340, width: 85, height: 18 },
];

const windSystem = {
  elapsed: 0,
  gustActive: false,
  gustTime: 0,
  direction: 1,
  strength: 0,
  nextGust: WIND_GUST_INTERVAL,
};

const windTokens = [
  {
    x: 760,
    y: 360,
    width: 18,
    height: 18,
    velocityX: 0,
    velocityY: 0,
    collected: false,
  },
  {
    x: 965,
    y: 340,
    width: 18,
    height: 18,
    velocityX: 0,
    velocityY: 0,
    collected: false,
  },
];

const windLedges = [
  {
    x: 760,
    y: 390,
    width: 90,
    guardX: 846,
    guarded: true,
  },
  {
    x: 965,
    y: 340,
    width: 90,
    guardX: 1055,
    guarded: false,
  },
];

const counterweightSystem = {
  damage: 0,
  failureLimit: COUNTERWEIGHT_FAILURE_LIMIT,
  stones: [
    {
      x: 770,
      y: 240,
      baseY: 240,
      targetY: 240,
      width: 78,
      height: 82,
      speed: 150,
      cracks: 0,
      hitCooldown: 0,
      reboundTimer: 0,
    },
    {
      x: 940,
      y: 240,
      baseY: 240,
      targetY: 240,
      width: 78,
      height: 82,
      speed: 135,
      cracks: 0,
      hitCooldown: 0,
      reboundTimer: 0,
    },
  ],
  pressurePads: [
    { x: 760, y: 486, width: 98, height: 16, pressure: 0 },
    { x: 930, y: 486, width: 98, height: 16, pressure: 0 },
  ],
};

const platforms = [
  { x: 0, y: 486, width: 550, height: 234 },
  { x: 690, y: 486, width: 590, height: 234 },
];

const thermalBridge = {
  x: 550,
  y: 486,
  width: 140,
  height: 234,
  active: false,
};

const thermalMechanism = {
  x: 470,
  y: 418,
  width: 310,
  height: 90,
};

const puzzleState = {
  hiddenPlatform: {
    x: 760,
    y: 390,
    width: 90,
    height: 20,
    revealed: false,
  },
  movablePlatform: {
    x: 840,
    y: 410,
    width: 120,
    height: 20,
    targetY: 410,
  },
  elevatedPlatforms: [
    { x: 920, y: 350, width: 130, height: 20 },
    { x: 1070, y: 290, width: 120, height: 20 },
    { x: 1080, y: 390, width: 90, height: 20 },
  ],
  gateSwitch: {
    x: 1040,
    y: 430,
    width: 42,
    height: 54,
    active: false,
  },
  gate: {
    x: 1170,
    y: 390,
    width: 28,
    height: 96,
    open: false,
  },
};

const bimetallicAssembly = {
  nodeA: { x: 532, y: 455 },
  nodeB: { x: 718, y: 455 },
  temperatureA: 18,
  temperatureB: 82,
  angleOffset: 0,
  bend: 0,
  targetBend: 0,
};

const thermalControl = {
  active: false,
  mode: "heating",
};

const circuitLatches = [
  {
    name: "EMBER",
    targetTemperature: 45,
    targetAngle: -42.55,
    activated: false,
    feedback: 0,
  },
  {
    name: "JADE",
    targetTemperature: 70,
    targetAngle: -13.8,
    activated: false,
    feedback: 0,
  },
  {
    name: "SUN",
    targetTemperature: 90,
    targetAngle: 9.2,
    activated: false,
    feedback: 0,
  },
];

let audioContext = null;
const audioState = {
  musicStarted: false,
  musicTimer: null,
  lastThermalOperation: null,
  lastWindState: false,
  lastLevelOneComplete: false,
  lastLevelTwoComplete: false,
  lastLevelTwoFailed: false,
};

const visualEffects = [];

const input = {
  left: false,
  right: false,
  jumpQueued: false,
  heat: false,
  cool: false,
};

const player = {
  x: PLAYER_SPAWN_X,
  y: PLAYER_SPAWN_Y,
  width: PLAYER_WIDTH,
  height: PLAYER_HEIGHT,
  velocityX: 0,
  velocityY: 0,
  facing: 1,
  grounded: true,
  state: "idle",
  stateTime: 0,
  landingTimer: 0,
  stepTimer: 0,
  health: 3,
  failed: false,
};

let previousFrameTime = 0;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);

  context.setTransform(
    canvas.width / GAME_WIDTH,
    0,
    0,
    canvas.height / GAME_HEIGHT,
    0,
    0
  );
  context.imageSmoothingEnabled = true;
}

function rectanglesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function pointInRect(point, rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function getPlayerRect() {
  return {
    x: player.x,
    y: player.y,
    width: player.width,
    height: player.height,
  };
}

function createLinearGradient(x0, y0, x1, y1, stops) {
  const gradient = context.createLinearGradient(x0, y0, x1, y1);
  for (const [position, color] of stops) {
    gradient.addColorStop(position, color);
  }
  return gradient;
}

function createRadialGradient(x0, y0, r0, x1, y1, r1, stops) {
  const gradient = context.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [position, color] of stops) {
    gradient.addColorStop(position, color);
  }
  return gradient;
}

function path(points, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1]);
  }
  context.closePath();
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function line(x0, y0, x1, y1, color, width = 1) {
  context.beginPath();
  context.moveTo(x0, y0);
  context.lineTo(x1, y1);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function circle(x, y, radius, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function roundedRect(x, y, width, height, radius, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawAtmosphere(time) {
  context.fillStyle = createLinearGradient(0, 0, 0, GAME_HEIGHT, [
    [0, "#0b1223"],
    [0.46, "#172949"],
    [0.72, "#304d58"],
    [1, "#101b25"],
  ]);
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  const moonGlow = createRadialGradient(1050, 112, 10, 1050, 112, 150, [
    [0, "rgba(255, 235, 166, 0.33)"],
    [0.35, "rgba(203, 226, 197, 0.12)"],
    [1, "rgba(170, 210, 192, 0)"],
  ]);
  context.fillStyle = moonGlow;
  context.fillRect(850, 0, 400, 300);
  circle(1050, 112, 45, "#d7e4cd");
  circle(1037, 99, 9, "rgba(100, 126, 131, 0.16)");
  circle(1068, 126, 13, "rgba(100, 126, 131, 0.12)");

  context.fillStyle = "rgba(198, 220, 209, 0.07)";
  context.beginPath();
  context.moveTo(0, 330);
  context.bezierCurveTo(120, 270, 260, 294, 390, 340);
  context.bezierCurveTo(520, 386, 650, 300, 780, 326);
  context.bezierCurveTo(930, 355, 1040, 270, 1280, 326);
  context.lineTo(1280, 470);
  context.lineTo(0, 470);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(14, 31, 40, 0.72)";
  context.beginPath();
  context.moveTo(0, 394);
  context.lineTo(145, 280);
  context.lineTo(265, 360);
  context.lineTo(382, 250);
  context.lineTo(515, 367);
  context.lineTo(666, 252);
  context.lineTo(800, 370);
  context.lineTo(955, 265);
  context.lineTo(1108, 365);
  context.lineTo(1280, 290);
  context.lineTo(1280, 470);
  context.lineTo(0, 470);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(9, 20, 28, 0.78)";
  context.beginPath();
  context.moveTo(0, 422);
  context.lineTo(180, 354);
  context.lineTo(330, 420);
  context.lineTo(488, 347);
  context.lineTo(640, 420);
  context.lineTo(792, 360);
  context.lineTo(946, 421);
  context.lineTo(1100, 344);
  context.lineTo(1280, 404);
  context.lineTo(1280, 494);
  context.lineTo(0, 494);
  context.closePath();
  context.fill();

  const drift = Math.sin(time * 0.00015) * 18;
  context.fillStyle = "rgba(220, 235, 224, 0.055)";
  context.beginPath();
  context.ellipse(260 + drift, 170, 120, 22, 0, 0, Math.PI * 2);
  context.ellipse(355 + drift, 178, 75, 15, 0, 0, Math.PI * 2);
  context.ellipse(820 - drift * 0.7, 218, 130, 25, 0, 0, Math.PI * 2);
  context.fill();

  for (let index = 0; index < 22; index += 1) {
    const x = (index * 149 + 73) % GAME_WIDTH;
    const y = 44 + ((index * 83) % 276);
    const alpha = 0.12 + ((index * 17) % 10) / 100;
    circle(x, y, 1.2, `rgba(215, 232, 212, ${alpha})`);
  }
}

function drawGoldenCircuit(x, y, scale = 1, alpha = 0.42) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.strokeStyle = `rgba(214, 170, 75, ${alpha})`;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-45, 0);
  context.lineTo(-18, 0);
  context.lineTo(-8, -10);
  context.lineTo(12, -10);
  context.lineTo(22, 0);
  context.lineTo(45, 0);
  context.moveTo(0, -40);
  context.lineTo(0, -20);
  context.lineTo(-8, -10);
  context.moveTo(0, 40);
  context.lineTo(0, 20);
  context.lineTo(12, 10);
  context.stroke();
  circle(-45, 0, 3.2, "#d7ad52");
  circle(45, 0, 3.2, "#d7ad52");
  circle(0, -40, 3.2, "#d7ad52");
  circle(0, 40, 3.2, "#d7ad52");
  context.restore();
}

function drawDistantPagoda() {
  context.fillStyle = "rgba(8, 18, 25, 0.68)";
  context.fillRect(798, 390, 12, 78);
  context.fillRect(846, 390, 12, 78);
  path([[770, 398], [824, 369], [878, 398]], "#0c1c25");
  path([[780, 396], [824, 377], [868, 396], [860, 404], [788, 404]], "#8a6b40");
  path([[785, 366], [824, 345], [864, 366]], "#0a1921");
  context.fillRect(816, 344, 16, 26);
  path([[806, 346], [824, 334], [842, 346]], "#8a6b40");
  line(824, 334, 824, 310, "#d5aa50", 2);
}

function drawJadePlatform() {
  context.fillStyle = createLinearGradient(0, 465, 0, 720, [
    [0, "#4d7167"],
    [0.32, "#31584f"],
    [1, "#172e31"],
  ]);
  context.fillRect(0, 486, GAME_WIDTH, 234);

  path([[0, 484], [120, 446], [1110, 446], [1280, 486], [1280, 534], [0, 534]], "#547a70");
  path([[0, 534], [1280, 534], [1280, 596], [0, 596]], "#274942");
  path([[0, 596], [1280, 596], [1280, 720], [0, 720]], "#18363a");

  context.fillStyle = "rgba(181, 214, 182, 0.11)";
  for (let x = -40; x < GAME_WIDTH; x += 128) {
    path([[x, 514], [x + 70, 514], [x + 108, 536], [x + 38, 536]], "rgba(185, 218, 190, 0.08)");
  }

  context.strokeStyle = "rgba(206, 179, 89, 0.25)";
  context.lineWidth = 2;
  for (let y = 570; y < 700; y += 52) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(GAME_WIDTH, y);
    context.stroke();
  }

  for (let x = 90; x < 1220; x += 175) {
    drawGoldenCircuit(x, 632, 0.9, 0.28);
  }

  context.fillStyle = "rgba(2, 15, 20, 0.35)";
  context.fillRect(0, 690, GAME_WIDTH, 30);
}

function drawGardenWall() {
  path([[0, 455], [144, 438], [144, 525], [0, 543]], "#31584f");
  path([[0, 455], [144, 438], [132, 423], [0, 438]], "#759589");
  path([[1136, 438], [1280, 455], [1280, 543], [1136, 525]], "#31584f");
  path([[1148, 423], [1280, 438], [1280, 455], [1136, 438]], "#759589");

  context.strokeStyle = "rgba(193, 219, 189, 0.13)";
  context.lineWidth = 2;
  for (let y = 469; y < 525; y += 28) {
    line(0, y, 144, y - 17);
    line(1136, y - 17, 1280, y);
  }
  for (let x = 25; x < 144; x += 38) {
    line(x, 448 - x * 0.08, x, 527 - x * 0.08);
  }

  drawGoldenCircuit(72, 481, 0.65, 0.42);
  drawGoldenCircuit(1208, 481, 0.65, 0.42);
}

function drawPavilion() {
  context.fillStyle = "rgba(3, 11, 17, 0.45)";
  context.fillRect(390, 372, 500, 126);

  context.fillStyle = "#2a473f";
  context.fillRect(432, 344, 416, 139);
  context.fillStyle = "#0d2526";
  context.fillRect(455, 375, 370, 108);

  for (let x = 468; x <= 806; x += 56) {
    context.fillStyle = "#5b6b52";
    context.fillRect(x, 357, 13, 126);
    context.fillStyle = "#b8843d";
    context.fillRect(x + 2, 357, 9, 126);
    context.fillStyle = "#d5ab54";
    context.fillRect(x + 4, 357, 3, 126);
  }

  context.fillStyle = "#0d1b22";
  context.fillRect(485, 399, 310, 84);
  context.fillStyle = "#17373a";
  context.fillRect(520, 415, 240, 68);

  context.strokeStyle = "rgba(215, 171, 80, 0.55)";
  context.lineWidth = 2;
  for (let x = 535; x <= 745; x += 42) {
    line(x, 417, x, 481);
  }
  line(520, 438, 760, 438);

  path([[390, 359], [432, 307], [847, 307], [889, 359]], "#1a2b2d");
  path([[390, 359], [432, 307], [847, 307], [889, 359], [862, 371], [416, 371]], "#2c453f");
  path([[432, 307], [472, 274], [808, 274], [847, 307]], "#0d2227");
  path([[472, 274], [525, 242], [756, 242], [808, 274]], "#20363a");
  path([[525, 242], [640, 210], [756, 242]], "#0a1d24");

  context.fillStyle = "#d4a84d";
  context.fillRect(398, 358, 482, 7);
  context.fillRect(438, 305, 403, 5);
  context.fillRect(478, 272, 324, 5);
  context.fillRect(528, 240, 224, 5);

  context.fillStyle = "#b17d3b";
  context.fillRect(638, 205, 4, 50);
  circle(640, 200, 7, "#dbb75b");
  path([[640, 195], [632, 177], [648, 177]], "#d6b35d");

  context.strokeStyle = "rgba(220, 179, 92, 0.28)";
  context.lineWidth = 2;
  for (let x = 470; x < 830; x += 58) {
    line(x, 320, x + 18, 348);
    line(x + 18, 348, x + 34, 320);
  }

  context.fillStyle = "#b78642";
  context.fillRect(456, 470, 368, 9);
  context.fillStyle = "#d7b45d";
  context.fillRect(456, 470, 368, 3);
}

function drawLantern(x, y, scale = 1, glow = 1) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);

  const aura = createRadialGradient(0, 25, 4, 0, 25, 52, [
    [0, `rgba(255, 196, 91, ${0.25 * glow})`],
    [1, "rgba(255, 174, 70, 0)"],
  ]);
  context.fillStyle = aura;
  context.fillRect(-60, -35, 120, 120);

  line(0, -48, 0, -10, "#b88b43", 3);
  path([[-22, -10], [22, -10], [28, 2], [22, 54], [-22, 54], [-28, 2]], "#9d4d2f");
  path([[-18, -5], [18, -5], [21, 2], [17, 48], [-17, 48], [-21, 2]], "#f2b858");
  context.fillStyle = "rgba(255, 227, 152, 0.78)";
  context.fillRect(-13, 0, 26, 43);
  context.strokeStyle = "#7d3d2c";
  context.lineWidth = 2;
  for (let xOffset = -14; xOffset <= 14; xOffset += 7) {
    line(xOffset, -3, xOffset, 49);
  }
  context.fillStyle = "#d49b48";
  context.fillRect(-27, -13, 54, 6);
  context.fillRect(-27, 51, 54, 6);
  line(0, 57, 0, 75, "#c79747", 2);
  path([[0, 75], [-8, 66], [8, 66]], "#d1a44f");
  context.restore();
}

function drawBamboo(x, baseY, height, lean, scale = 1) {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.strokeStyle = "#4f8a60";
  context.lineWidth = 7;
  context.beginPath();
  context.moveTo(0, 0);
  context.quadraticCurveTo(lean * 0.35, -height * 0.55, lean, -height);
  context.stroke();

  context.strokeStyle = "#8cad70";
  context.lineWidth = 2;
  for (let segment = 0; segment < 6; segment += 1) {
    const y = -segment * (height / 6);
    const segmentX = lean * (segment / 6);
    line(segmentX - 8, y, segmentX + 8, y, "#bdd199", 2);
  }

  context.fillStyle = "#5f9c69";
  for (let index = 0; index < 7; index += 1) {
    const y = -height * (0.24 + index * 0.1);
    const stemX = lean * (0.24 + index * 0.1);
    const direction = index % 2 === 0 ? 1 : -1;
    context.save();
    context.translate(stemX, y);
    context.rotate(direction * (0.35 + (index % 3) * 0.12));
    context.beginPath();
    context.ellipse(direction * 24, 0, 27, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  context.restore();
}

function drawBambooCluster(x, baseY, mirror = false) {
  const direction = mirror ? -1 : 1;
  drawBamboo(x, baseY, 230, 18 * direction, 1);
  drawBamboo(x + 25 * direction, baseY, 190, -12 * direction, 0.92);
  drawBamboo(x - 22 * direction, baseY, 175, 24 * direction, 0.86);
  drawBamboo(x + 6 * direction, baseY, 145, -20 * direction, 0.78);
}

function drawFloweringTree(time) {
  context.strokeStyle = "#5a4238";
  context.lineWidth = 18;
  context.beginPath();
  context.moveTo(1010, 600);
  context.bezierCurveTo(995, 522, 1016, 460, 985, 405);
  context.stroke();
  context.lineWidth = 11;
  context.beginPath();
  context.moveTo(985, 447);
  context.bezierCurveTo(930, 412, 895, 405, 864, 370);
  context.moveTo(994, 432);
  context.bezierCurveTo(1040, 378, 1085, 370, 1128, 325);
  context.moveTo(986, 410);
  context.bezierCurveTo(948, 362, 945, 326, 922, 298);
  context.stroke();

  const sway = Math.sin(time * 0.0007) * 3;
  const blossomClusters = [
    [865, 370, 48],
    [907, 323, 45],
    [970, 373, 55],
    [1022, 336, 52],
    [1082, 320, 50],
    [1135, 326, 43],
    [941, 402, 43],
    [1055, 392, 45],
  ];
  for (let index = 0; index < blossomClusters.length; index += 1) {
    const [x, y, radius] = blossomClusters[index];
    const glow = createRadialGradient(x + sway, y, 2, x + sway, y, radius, [
      [0, "rgba(255, 199, 202, 0.88)"],
      [0.55, "rgba(224, 129, 148, 0.63)"],
      [1, "rgba(178, 93, 123, 0)"],
    ]);
    context.fillStyle = glow;
    context.fillRect(x - radius + sway, y - radius, radius * 2, radius * 2);
    for (let petal = 0; petal < 7; petal += 1) {
      const angle = (petal / 7) * Math.PI * 2;
      circle(
        x + Math.cos(angle) * radius * 0.45 + sway,
        y + Math.sin(angle) * radius * 0.35,
        radius * 0.18,
        index % 2 === 0 ? "#d98b9d" : "#efa0a6"
      );
    }
  }

  context.fillStyle = "rgba(34, 50, 40, 0.7)";
  context.beginPath();
  context.ellipse(1012, 602, 90, 18, 0, 0, Math.PI * 2);
  context.fill();
}

function drawForegroundPlants(time) {
  const breeze = Math.sin(time * 0.001) * 2;
  context.strokeStyle = "#547d55";
  context.lineWidth = 4;
  for (let index = 0; index < 24; index += 1) {
    const x = 210 + index * 36;
    const height = 38 + (index % 5) * 8;
    context.beginPath();
    context.moveTo(x, 720);
    context.quadraticCurveTo(x + breeze, 680, x + 8 + breeze, 720 - height);
    context.stroke();
  }

  context.fillStyle = "#d1a64e";
  for (let index = 0; index < 12; index += 1) {
    const x = 320 + index * 72;
    const y = 686 - (index % 3) * 5;
    circle(x, y, 3, "#d1a64e");
    line(x, y + 3, x, y + 18, "#5b7c56", 2);
  }
}

function drawAtmosphericParticles(time) {
  for (let index = 0; index < 18; index += 1) {
    const x = (index * 97 + time * 0.012) % (GAME_WIDTH + 80) - 40;
    const y = 130 + ((index * 67 + time * 0.006) % 520);
    const alpha = 0.12 + (index % 4) * 0.035;
    circle(x, y, 1.2 + (index % 3), `rgba(225, 203, 128, ${alpha})`);
  }
}

function drawPit() {
  context.fillStyle = "#061216";
  context.fillRect(550, 486, 140, 234);
  context.fillStyle = createLinearGradient(550, 486, 690, 486, [
    [0, "#9e7438"],
    [0.22, "#d2ab55"],
    [0.78, "#d2ab55"],
    [1, "#9e7438"],
  ]);
  context.fillRect(550, 482, 140, 5);

  context.fillStyle = "rgba(111, 152, 135, 0.18)";
  context.fillRect(567, 506, 106, 214);
  context.strokeStyle = "rgba(209, 176, 91, 0.24)";
  context.lineWidth = 2;
  line(558, 506, 682, 506);
  line(558, 548, 682, 548);
  line(558, 590, 682, 590);
  line(558, 632, 682, 632);
  line(558, 674, 682, 674);
}

function clampTemperature(value) {
  return Math.max(
    MIN_TEMPERATURE,
    Math.min(MAX_TEMPERATURE, value)
  );
}

function updateTemperatureSystem(deltaTime) {
  let operation = null;
  if (input.heat) {
    operation = "heating";
  } else if (input.cool) {
    operation = "cooling";
  } else if (thermalControl.active) {
    operation = thermalControl.mode;
  }

  if (operation !== audioState.lastThermalOperation) {
    if (operation === "heating" || operation === "cooling") {
      playThermalSound(operation);
    }
    audioState.lastThermalOperation = operation;
  }

  if (operation === "heating") {
    bimetallicAssembly.temperatureA = clampTemperature(
      bimetallicAssembly.temperatureA +
        HEATING_RATE * deltaTime
    );
  } else if (operation === "cooling") {
    bimetallicAssembly.temperatureA = clampTemperature(
      bimetallicAssembly.temperatureA -
        COOLING_RATE * deltaTime
    );
  }
}

function getAudioContext() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }
  if (!audioContext) {
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function playTone(frequency, duration, volume = 0.04, type = "sine", endFrequency = frequency) {
  const contextForAudio = getAudioContext();
  if (!contextForAudio) {
    return;
  }
  const oscillator = contextForAudio.createOscillator();
  const gain = contextForAudio.createGain();
  const now = contextForAudio.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(
    Math.max(20, endFrequency),
    now + duration
  );
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain);
  gain.connect(contextForAudio.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function playNoise(duration, volume = 0.025, lowpassFrequency = 900) {
  const contextForAudio = getAudioContext();
  if (!contextForAudio) {
    return;
  }
  const frameCount = Math.ceil(contextForAudio.sampleRate * duration);
  const buffer = contextForAudio.createBuffer(
    1,
    frameCount,
    contextForAudio.sampleRate
  );
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frameCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
  }
  const source = contextForAudio.createBufferSource();
  const filter = contextForAudio.createBiquadFilter();
  const gain = contextForAudio.createGain();
  const now = contextForAudio.currentTime;
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = lowpassFrequency;
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(contextForAudio.destination);
  source.start(now);
}

function playGardenMusic() {
  const notes = [220, 261.63, 329.63, 392, 329.63, 261.63];
  const note = notes[Math.floor(audioContext.currentTime / 1.6) % notes.length];
  playTone(note, 1.25, 0.016, "sine", note * 0.98);
  playTone(note / 2, 1.35, 0.012, "triangle", note / 2);
}

function startGardenMusic() {
  if (audioState.musicStarted) {
    return;
  }
  const contextForAudio = getAudioContext();
  if (!contextForAudio) {
    return;
  }
  audioState.musicStarted = true;
  playGardenMusic();
  audioState.musicTimer = window.setInterval(playGardenMusic, 1600);
}

function playMovementSound() {
  playNoise(0.07, 0.012, 420);
  playTone(105, 0.08, 0.012, "triangle", 78);
}

function playJumpSound() {
  playTone(180, 0.23, 0.035, "sine", 420);
  playNoise(0.12, 0.014, 650);
}

function playLandingSound() {
  playNoise(0.16, 0.035, 500);
  playTone(90, 0.16, 0.025, "triangle", 58);
}

function playThermalSound(operation) {
  if (operation === "heating") {
    playTone(180, 0.32, 0.026, "sine", 520);
    playNoise(0.22, 0.014, 1300);
  } else {
    playTone(430, 0.28, 0.026, "sine", 150);
    playNoise(0.18, 0.011, 740);
  }
}

function playVictorySound() {
  [392, 493.88, 587.33, 783.99].forEach((frequency, index) => {
    window.setTimeout(
      () => playTone(frequency, 0.5, 0.038, "sine", frequency * 1.01),
      index * 150
    );
  });
}

function playFailureSound() {
  playTone(190, 0.65, 0.055, "sawtooth", 55);
  playNoise(0.55, 0.035, 380);
}

function playWindSound() {
  playNoise(1.2, 0.025, 560);
  playTone(135, 1.1, 0.016, "triangle", 95);
}

function spawnVisualEffect(x, y, color, count = 8, force = 1) {
  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / count + Math.random() * 0.35;
    const speed = (30 + Math.random() * 55) * force;
    visualEffects.push({
      x,
      y,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed - 20,
      life: 0.45 + Math.random() * 0.45,
      maxLife: 0.9,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

function updateVisualEffects(deltaTime) {
  for (let index = visualEffects.length - 1; index >= 0; index -= 1) {
    const effect = visualEffects[index];
    effect.life -= deltaTime;
    if (effect.life <= 0) {
      visualEffects.splice(index, 1);
      continue;
    }
    effect.x += effect.velocityX * deltaTime;
    effect.y += effect.velocityY * deltaTime;
    effect.velocityY += 110 * deltaTime;
  }
}

function drawVisualEffects() {
  for (const effect of visualEffects) {
    const alpha = Math.max(0, effect.life / effect.maxLife);
    context.fillStyle = effect.color.replace(
      "1)",
      `${alpha})`
    );
    context.beginPath();
    context.arc(effect.x, effect.y, effect.size * alpha, 0, Math.PI * 2);
    context.fill();
  }
}

function playLatchTone(state) {
  const contextForAudio = getAudioContext();
  if (!contextForAudio) {
    return;
  }

  const oscillator = contextForAudio.createOscillator();
  const gain = contextForAudio.createGain();
  const now = contextForAudio.currentTime;
  const isActivated = state === "activated";

  oscillator.type = isActivated ? "sine" : "square";
  oscillator.frequency.setValueAtTime(isActivated ? 340 : 110, now);
  oscillator.frequency.exponentialRampToValueAtTime(
    isActivated ? 760 : 72,
    now + 0.18
  );
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(
    isActivated ? 0.075 : 0.045,
    now + 0.025
  );
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

  oscillator.connect(gain);
  gain.connect(contextForAudio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.24);
  if (state === "activated") {
    const effectX =
      activeLevel === 2
        ? levelTwoAssembly.x + levelTwoAssembly.width / 2
        : 625;
    const effectY =
      activeLevel === 2
        ? levelTwoAssembly.y + 90
        : 455;
    spawnVisualEffect(
      effectX,
      effectY,
      "rgba(111, 215, 164, 1)",
      11,
      1
    );
  }
}

function updateAudioEffects() {
  const levelOneComplete = levelOne.completed;
  if (
    levelOneComplete &&
    !audioState.lastLevelOneComplete
  ) {
    playVictorySound();
  }
  audioState.lastLevelOneComplete = levelOneComplete;

  const levelTwoComplete = levelTwo.completed;
  if (
    levelTwoComplete &&
    !audioState.lastLevelTwoComplete
  ) {
    playVictorySound();
  }
  audioState.lastLevelTwoComplete = levelTwoComplete;

  const failure =
    player.failed || levelTwo.failed;
  if (failure && !audioState.lastLevelTwoFailed) {
    playFailureSound();
  }
  audioState.lastLevelTwoFailed = failure;
}

function updateCircuitLatches(deltaTime) {
  const currentTemperature =
    bimetallicAssembly.temperatureA;
  const currentAngle = bimetallicAssembly.bend;
  const currentLatch =
    circuitLatches[levelOne.nextLatchIndex];

  for (const latch of circuitLatches) {
    latch.feedback = Math.max(0, latch.feedback - deltaTime * 2.2);
  }

  if (!currentLatch) {
    return;
  }

  const temperatureReached =
    Math.abs(currentTemperature - currentLatch.targetTemperature) <=
    LATCH_TEMPERATURE_TOLERANCE;
  const angleReached =
    Math.abs(currentAngle - currentLatch.targetAngle) <=
    LATCH_ANGLE_TOLERANCE;

  if (temperatureReached && angleReached) {
    currentLatch.activated = true;
    currentLatch.feedback = 1;
    levelOne.nextLatchIndex += 1;
    playLatchTone("activated");
  }
}

function updateLevelOne() {
  if (levelOne.nextLatchIndex < circuitLatches.length) {
    levelOne.stage = levelOne.nextLatchIndex;
  } else if (!puzzleState.gateSwitch.active) {
    levelOne.stage = 3;
  } else if (player.x < puzzleState.gate.x + puzzleState.gate.width) {
    levelOne.stage = 4;
  } else {
    levelOne.stage = 5;
    levelOne.completed = true;
    interfaceState.state = "level-completed";
  }
}

function updatePuzzlePlatforms(deltaTime) {
  const emberLatch = circuitLatches[0];
  const jadeLatch = circuitLatches[1];
  const sunLatch = circuitLatches[2];
  const hiddenPlatform = puzzleState.hiddenPlatform;
  const movablePlatform = puzzleState.movablePlatform;

  hiddenPlatform.revealed = emberLatch.activated;
  movablePlatform.targetY = jadeLatch.activated ? 350 : 410;
  movablePlatform.y +=
    (movablePlatform.targetY - movablePlatform.y) *
    Math.min(1, deltaTime * 4);
  puzzleState.gate.open =
    puzzleState.gateSwitch.active && sunLatch.activated;
}

function resetCounterweightSystem() {
  counterweightSystem.damage = 0;
  levelTwo.failed = false;
  for (const stone of counterweightSystem.stones) {
    stone.y = stone.baseY;
    stone.targetY = stone.baseY;
    stone.cracks = 0;
    stone.hitCooldown = 0;
    stone.reboundTimer = 0;
  }
  for (const pad of counterweightSystem.pressurePads) {
    pad.pressure = 0;
  }
  windSystem.elapsed = 0;
  windSystem.gustActive = false;
  windSystem.gustTime = 0;
  windSystem.direction = 1;
  windSystem.strength = 0;
  windSystem.nextGust = WIND_GUST_INTERVAL;
  windTokens[0].x = 760;
  windTokens[0].y = 360;
  windTokens[0].velocityX = 0;
  windTokens[0].velocityY = 0;
  windTokens[0].collected = false;
  windTokens[1].x = 965;
  windTokens[1].y = 340;
  windTokens[1].velocityX = 0;
  windTokens[1].velocityY = 0;
  windTokens[1].collected = false;
}

function resetLevelTwoAssembly() {
  levelTwo.failed = false;
  levelTwo.completed = false;
  levelTwo.nextLatchIndex = 0;
  levelTwo.stage = 0;
  levelTwo.timeRemaining = 25;
  levelTwo.failureReason = "";
  levelTwo.exitSwitchActive = false;
  levelTwo.exitGate.open = false;
  levelTwoAssembly.selectedStrip = 0;
  levelTwoAssembly.bridgeActive = false;
  const temperatures = [18, 20, 22];
  levelTwoAssembly.strips.forEach((strip, index) => {
    strip.temperature = temperatures[index];
    strip.angleOffset = 0;
    strip.bend = 0;
    strip.targetBend = 0;
  });
  for (const latch of levelTwoLatches) {
    latch.activated = false;
    latch.feedback = 0;
  }
}

function getStoneOverlap(stone) {
  return rectanglesOverlap(getPlayerRect(), stone);
}

function resolvePlayerStoneCollision(stone, previousPlayerRect) {
  const currentPlayerRect = getPlayerRect();
  if (!rectanglesOverlap(currentPlayerRect, stone)) {
    return false;
  }

  const previousBottom =
    previousPlayerRect.y + previousPlayerRect.height;
  const previousTop = previousPlayerRect.y;
  const stoneBottom = stone.y + stone.height;

  if (previousBottom <= stone.y + 6) {
    player.y = stone.y - player.height;
    player.velocityY = 0;
  } else if (previousTop >= stoneBottom - 6) {
    player.y = stoneBottom;
    player.velocityY = 0;
  } else if (
    previousPlayerRect.x + previousPlayerRect.width <= stone.x + 6
  ) {
    player.x = stone.x - player.width;
    player.velocityX = 0;
  } else {
    player.x = stone.x + stone.width;
    player.velocityX = 0;
  }
  return true;
}

function updateLevelTwoAssembly(deltaTime) {
  const selectedStrip =
    levelTwoAssembly.strips[levelTwoAssembly.selectedStrip];
  let operation = null;
  if (input.heat) {
    operation = "heating";
  } else if (input.cool) {
    operation = "cooling";
  }

  if (operation !== audioState.lastThermalOperation) {
    if (operation === "heating" || operation === "cooling") {
      playThermalSound(operation);
    }
    audioState.lastThermalOperation = operation;
  }

  if (operation === "heating") {
    selectedStrip.temperature = clampTemperature(
      selectedStrip.temperature + HEATING_RATE * deltaTime
    );
  } else if (operation === "cooling") {
    selectedStrip.temperature = clampTemperature(
      selectedStrip.temperature - COOLING_RATE * deltaTime
    );
  }

  for (const strip of levelTwoAssembly.strips) {
    strip.targetBend = Math.max(
      -MAX_BEND_ANGLE,
      Math.min(
        MAX_BEND_ANGLE,
        (strip.temperature - strip.referenceTemperature) *
          BEND_PER_TEMPERATURE_DEGREE +
          strip.angleOffset
      )
    );
    strip.bend +=
      (strip.targetBend - strip.bend) *
      Math.min(1, deltaTime * 5);
  }

  const currentLatch =
    levelTwoLatches[levelTwo.nextLatchIndex];
  if (
    currentLatch &&
    windTokens.filter((token) => token.collected).length >=
      currentLatch.requiredTokens &&
    levelTwoAssembly.selectedStrip === currentLatch.stripIndex &&
    Math.abs(
      selectedStrip.temperature - currentLatch.targetTemperature
    ) <= LATCH_TEMPERATURE_TOLERANCE &&
    Math.abs(selectedStrip.bend - currentLatch.targetAngle) <=
      LATCH_ANGLE_TOLERANCE
  ) {
    currentLatch.activated = true;
    currentLatch.feedback = 1;
    levelTwo.nextLatchIndex += 1;
    levelTwo.timeRemaining = 25;
    playLatchTone("activated");
  }

  for (const latch of levelTwoLatches) {
    latch.feedback = Math.max(0, latch.feedback - deltaTime * 2.2);
  }

  levelTwoAssembly.bridgeActive = levelTwo.nextLatchIndex >= 1;
}

function updateLevelTwoProgression(deltaTime) {
  if (levelTwo.failed || levelTwo.completed) {
    return;
  }

  if (levelTwo.nextLatchIndex < levelTwoLatches.length) {
    levelTwo.stage = levelTwo.nextLatchIndex;
  } else if (!levelTwo.exitSwitchActive) {
    levelTwo.stage = 4;
  } else if (player.x < levelTwo.exitGate.x + levelTwo.exitGate.width) {
    levelTwo.stage = 5;
  } else {
    levelTwo.stage = 6;
    levelTwo.completed = true;
    interfaceState.state = "victory";
  }

  levelTwo.timeRemaining -= deltaTime;
  if (levelTwo.timeRemaining <= 0) {
    levelTwo.timeRemaining = 0;
    levelTwo.failed = true;
    interfaceState.state = "game-over";
    levelTwo.failureReason =
      "The decision window expired.";
  }
}

function cycleLevelTwoStrip() {
  levelTwoAssembly.selectedStrip =
    (levelTwoAssembly.selectedStrip + 1) %
    levelTwoAssembly.strips.length;
  playLatchTone("activated");
}

function adjustLevelTwoAngle(amount) {
  const selectedStrip =
    levelTwoAssembly.strips[levelTwoAssembly.selectedStrip];
  selectedStrip.angleOffset = Math.max(
    -35,
    Math.min(35, selectedStrip.angleOffset + amount)
  );
}

function updateCounterweightSystem(deltaTime) {
  if (levelTwo.failed || levelTwo.completed) {
    return;
  }

  counterweightSystem.pressurePads.forEach((pad, index) => {
    const previousPlayerRect = getPlayerRect();
    const playerOnPad =
      player.grounded &&
      player.x + player.width > pad.x &&
      player.x < pad.x + pad.width;
    const targetPressure = playerOnPad ? 1 : 0;
    pad.pressure +=
      (targetPressure - pad.pressure) *
      Math.min(1, deltaTime * 8);

    const stone = counterweightSystem.stones[index];
    stone.hitCooldown = Math.max(0, stone.hitCooldown - deltaTime);
    stone.reboundTimer = Math.max(0, stone.reboundTimer - deltaTime);
    stone.targetY =
      playerOnPad && stone.reboundTimer === 0
        ? pad.y - stone.height
        : stone.baseY;

    const direction = stone.targetY > stone.y ? 1 : -1;
    const distance = Math.abs(stone.targetY - stone.y);
    const movement = Math.min(distance, stone.speed * deltaTime);
    stone.y += direction * movement;
    if (stone.y + stone.height > pad.y) {
      stone.y = pad.y - stone.height;
    }

    const stoneHit =
      stone.hitCooldown === 0 &&
      resolvePlayerStoneCollision(stone, previousPlayerRect);
    if (stoneHit) {
      counterweightSystem.damage += 1;
      stone.cracks = Math.min(3, stone.cracks + 1);
      stone.hitCooldown = 1.35;
      stone.reboundTimer = 1.1;
      stone.targetY = stone.baseY;
      player.velocityY = -330;
      player.y -= 8;
      playLatchTone("locked");
      playNoise(0.34, 0.065, 620);
      playTone(120, 0.34, 0.04, "sawtooth", 62);
      spawnVisualEffect(
        stone.x + stone.width / 2,
        stone.y + stone.height / 2,
        "rgba(224, 180, 98, 1)",
        14,
        1.2
      );

      if (
        counterweightSystem.damage >=
        counterweightSystem.failureLimit
      ) {
        levelTwo.failed = true;
        interfaceState.state = "game-over";
        levelTwo.failureReason =
          "The counterweight system reached its failure limit.";
        player.velocityX = 0;
        player.velocityY = 0;
      }
    }
  });
}

function updateWindSystem(deltaTime) {
  if (activeLevel !== 2 || levelTwo.failed) {
    return;
  }

  windSystem.elapsed += deltaTime;
  if (
    !windSystem.gustActive &&
    windSystem.elapsed >= windSystem.nextGust
  ) {
    windSystem.gustActive = true;
    windSystem.gustTime = 0;
    windSystem.direction = windSystem.direction * -1;
  }

  if (windSystem.gustActive) {
    windSystem.gustTime += deltaTime;
    const fadeIn = Math.min(1, windSystem.gustTime / 0.45);
    const fadeOut = Math.min(
      1,
      (WIND_GUST_DURATION - windSystem.gustTime) / 0.65
    );
    windSystem.strength =
      Math.max(0, Math.min(fadeIn, fadeOut)) * 190;
    if (windSystem.gustTime >= WIND_GUST_DURATION) {
      windSystem.gustActive = false;
      windSystem.strength = 0;
      windSystem.nextGust =
        windSystem.elapsed + WIND_GUST_INTERVAL;
    }
  }

  if (windSystem.gustActive !== audioState.lastWindState) {
    if (windSystem.gustActive) {
      playWindSound();
    }
    audioState.lastWindState = windSystem.gustActive;
  }

  for (let index = 0; index < windTokens.length; index += 1) {
    const token = windTokens[index];
    if (token.collected) {
      continue;
    }

    token.velocityX +=
      windSystem.direction * windSystem.strength * deltaTime;
    token.velocityX *= Math.pow(0.985, deltaTime * 60);
    token.x += token.velocityX * deltaTime;
    token.x = Math.max(680, Math.min(1190, token.x));

    const ledge = windLedges[index];
    const previousBottom = token.y + token.height;
    token.velocityY += 540 * deltaTime;
    token.y += token.velocityY * deltaTime;
    const currentBottom = token.y + token.height;
    const horizontalOverlap =
      token.x + token.width > ledge.x &&
      token.x < ledge.x + ledge.width;
    if (
      horizontalOverlap &&
      token.velocityY >= 0 &&
      previousBottom <= ledge.y + 5 &&
      currentBottom >= ledge.y
    ) {
      token.y = ledge.y - token.height;
      token.velocityY = 0;
    }

    if (ledge.guarded && token.x + token.width > ledge.guardX) {
      token.x = ledge.guardX - token.width;
      token.velocityX *= -0.25;
    }
    if (!ledge.guarded && token.x > ledge.x + ledge.width) {
      token.y += 4;
    }

    const playerOverlap = rectanglesOverlap(
      getPlayerRect(),
      token
    );
    if (playerOverlap) {
      token.collected = true;
      playLatchTone("activated");
    }
  }
}

function attemptLatchActivation() {
  const currentTemperature =
    bimetallicAssembly.temperatureA;
  const currentAngle = bimetallicAssembly.bend;
  const hasMatchingLatch = circuitLatches.some((latch) => {
    return (
      Math.abs(currentTemperature - latch.targetTemperature) <=
        LATCH_TEMPERATURE_TOLERANCE &&
      Math.abs(currentAngle - latch.targetAngle) <=
        LATCH_ANGLE_TOLERANCE
    );
  });
  if (!hasMatchingLatch) {
    playLatchTone("locked");
  }
}

function attemptLevelTwoLatchActivation() {
  const currentLatch =
    levelTwoLatches[levelTwo.nextLatchIndex];
  const selectedStrip =
    levelTwoAssembly.strips[levelTwoAssembly.selectedStrip];
  const hasMatchingLatch =
    currentLatch &&
    currentLatch.stripIndex === levelTwoAssembly.selectedStrip &&
    windTokens.filter((token) => token.collected).length >=
      currentLatch.requiredTokens &&
    Math.abs(
      selectedStrip.temperature - currentLatch.targetTemperature
    ) <= LATCH_TEMPERATURE_TOLERANCE &&
    Math.abs(selectedStrip.bend - currentLatch.targetAngle) <=
      LATCH_ANGLE_TOLERANCE;
  playLatchTone(hasMatchingLatch ? "activated" : "locked");
}

function updateBimetallicAssembly(deltaTime) {
  updateTemperatureSystem(deltaTime);
  const temperatureDifference =
    bimetallicAssembly.temperatureA -
    bimetallicAssembly.temperatureB;
  bimetallicAssembly.targetBend = Math.max(
    -MAX_BEND_ANGLE,
    Math.min(
      MAX_BEND_ANGLE,
      temperatureDifference * BEND_PER_TEMPERATURE_DEGREE +
        bimetallicAssembly.angleOffset
    )
  );
  bimetallicAssembly.bend +=
    (bimetallicAssembly.targetBend - bimetallicAssembly.bend) *
    Math.min(1, deltaTime * 5);
  thermalBridge.active = bimetallicAssembly.bend > 18;
}

function drawThermalMechanism(time) {
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  const bend = bimetallicAssembly.bend;
  const nodeA = bimetallicAssembly.nodeA;
  const nodeB = bimetallicAssembly.nodeB;
  context.save();

  const glow = createRadialGradient(625, 455, 4, 625, 455, 160, [
    [0, `rgba(235, 191, 90, ${0.12 + pulse * 0.08})`],
    [1, "rgba(235, 191, 90, 0)"],
  ]);
  context.fillStyle = glow;
  context.fillRect(460, 380, 330, 150);

  roundedRect(470, 418, 310, 90, 12, "#2f5b50", "#9fc3a7", 2);
  roundedRect(482, 429, 286, 68, 8, "#17352f", "#d2ad57", 2);
  context.fillStyle = "rgba(180, 215, 187, 0.12)";
  context.fillRect(494, 439, 262, 48);

  context.strokeStyle = "#d8b65d";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(494, 444);
  context.lineTo(756, 444);
  context.moveTo(494, 482);
  context.lineTo(756, 482);
  context.stroke();

  const controlY = 455 - bend * 0.58;
  const stripOffset = 8;
  context.lineCap = "round";
  context.lineWidth = 8;
  context.strokeStyle = "#c88445";
  context.beginPath();
  context.moveTo(nodeA.x, nodeA.y - stripOffset);
  context.quadraticCurveTo(625, controlY - stripOffset, nodeB.x, nodeB.y - stripOffset);
  context.stroke();
  context.lineWidth = 6;
  context.strokeStyle = "#73b891";
  context.beginPath();
  context.moveTo(nodeA.x, nodeA.y + stripOffset);
  context.quadraticCurveTo(625, controlY + stripOffset, nodeB.x, nodeB.y + stripOffset);
  context.stroke();

  context.lineWidth = 2;
  context.strokeStyle = "rgba(247, 222, 137, 0.72)";
  context.beginPath();
  context.moveTo(nodeA.x, nodeA.y - stripOffset);
  context.quadraticCurveTo(625, controlY - stripOffset, nodeB.x, nodeB.y - stripOffset);
  context.stroke();

  for (const node of [nodeA, nodeB]) {
    circle(node.x, node.y, 13, "#163b36", "#d7b45a", 3);
    circle(node.x, node.y, 5, "#e5c66c");
  }

  context.fillStyle = "#d7b45a";
  context.font = "bold 11px Georgia";
  context.textAlign = "center";
  context.fillText(`${Math.round(bimetallicAssembly.temperatureA)} C`, nodeA.x, 433);
  context.fillText(`${Math.round(bimetallicAssembly.temperatureB)} C`, nodeB.x, 433);

  context.fillStyle = "rgba(220, 230, 213, 0.82)";
  context.font = "10px Georgia";
  context.fillText(
    `CURRENT ${Math.round(bimetallicAssembly.temperatureA)} C`,
    nodeA.x,
    514
  );
  context.fillText(
    `RANGE ${MIN_TEMPERATURE}-${MAX_TEMPERATURE} C`,
    nodeB.x,
    514
  );
  context.fillStyle = thermalControl.active
    ? "#f2d270"
    : "rgba(220, 230, 213, 0.55)";
  context.font = "bold 10px Georgia";
  context.fillText(
    thermalControl.active
      ? `MODE ${thermalControl.mode.toUpperCase()}`
      : "MODE INACTIVE",
    625,
    420
  );

  context.fillStyle = "rgba(220, 230, 213, 0.82)";
  context.font = "11px Georgia";
  context.fillText(
    `BEND ${Math.round(bimetallicAssembly.bend)} DEG`,
    625,
    501
  );

  const feedback = Math.abs(bimetallicAssembly.bend);
  context.strokeStyle = `rgba(244, 204, 102, ${0.25 + Math.min(0.55, feedback / 90)})`;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(625, 475);
  context.lineTo(625, 475 - bend * 0.55);
  context.stroke();
  circle(625, 475 - bend * 0.55, 3, "#f2d270");
  context.restore();
}

function drawCircuitLatches() {
  const panelX = 470;
  const panelY = 516;
  const panelWidth = 310;
  const panelHeight = 92;

  roundedRect(
    panelX,
    panelY,
    panelWidth,
    panelHeight,
    10,
    "rgba(10, 28, 29, 0.92)",
    "#9bb69f",
    2
  );
  context.fillStyle = "#d7b45a";
  context.font = "bold 11px Georgia";
  context.textAlign = "left";
  context.fillText("CIRCUIT LATCHES", panelX + 14, panelY + 18);

  for (let index = 0; index < circuitLatches.length; index += 1) {
    const latch = circuitLatches[index];
    const isNextLatch =
      index === levelOne.nextLatchIndex &&
      !latch.activated;
    const rowY = panelY + 30 + index * 20;
    const activeColor = latch.activated ? "#67d69b" : "#af6658";
    const feedbackScale =
      latch.activated && latch.feedback > 0
        ? 1 + latch.feedback * 0.55
        : 1;

    context.save();
    context.translate(panelX + 25, rowY);
    context.scale(feedbackScale, feedbackScale);
    circle(0, 0, 6, activeColor, "#d5c890", 1);
    context.restore();

    context.fillStyle = latch.activated ? "#9be1b7" : "#c7c5b2";
    context.font = "bold 10px Georgia";
    context.fillText(latch.name, panelX + 40, rowY + 4);
    context.fillStyle = "rgba(220, 230, 213, 0.72)";
    context.font = "10px Georgia";
    context.fillText(
      `${latch.targetTemperature} C / ${Math.round(latch.targetAngle)} DEG`,
      panelX + 112,
      rowY + 4
    );
    context.fillStyle = latch.activated ? "#69d89d" : "#dc8474";
    context.font = "bold 10px Georgia";
    context.textAlign = "right";
    context.fillText(
      latch.activated
        ? "ACTIVATED"
        : isNextLatch
          ? "NEXT / LOCKED"
          : "LOCKED",
      panelX + panelWidth - 12,
      rowY + 4
    );
    context.textAlign = "left";
  }
}

function drawThermalBridge(active = thermalBridge.active) {
  if (!active) {
    return;
  }

  context.fillStyle = createLinearGradient(550, 486, 690, 486, [
    [0, "#8c6736"],
    [0.2, "#d4ad55"],
    [0.5, "#f2d270"],
    [0.8, "#d4ad55"],
    [1, "#8c6736"],
  ]);
  context.fillRect(550, 482, 140, 8);
  context.fillStyle = "rgba(250, 220, 133, 0.3)";
  context.fillRect(558, 483, 124, 2);

  context.strokeStyle = "rgba(246, 204, 104, 0.62)";
  context.lineWidth = 2;
  for (let x = 568; x < 682; x += 24) {
    line(x, 489, x + 12, 489);
  }
}

function drawPuzzlePlatforms(time) {
  const hiddenPlatform = puzzleState.hiddenPlatform;
  if (hiddenPlatform.revealed) {
    const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
    context.fillStyle = `rgba(113, 193, 156, ${0.55 + pulse * 0.25})`;
    context.fillRect(
      hiddenPlatform.x,
      hiddenPlatform.y,
      hiddenPlatform.width,
      hiddenPlatform.height
    );
    context.fillStyle = "#d7b45a";
    context.fillRect(
      hiddenPlatform.x,
      hiddenPlatform.y,
      hiddenPlatform.width,
      3
    );
    context.fillStyle = "#d7b45a";
    context.font = "bold 9px Georgia";
    context.textAlign = "center";
    context.fillText(
      "EMBER UNLOCK",
      hiddenPlatform.x + hiddenPlatform.width / 2,
      hiddenPlatform.y - 10
    );
  }

  const movablePlatform = puzzleState.movablePlatform;
  context.fillStyle = "#4d806b";
  context.fillRect(
    movablePlatform.x,
    movablePlatform.y,
    movablePlatform.width,
    movablePlatform.height
  );
  context.fillStyle = "#d7b45a";
  context.fillRect(
    movablePlatform.x,
    movablePlatform.y,
    movablePlatform.width,
    3
  );
  context.fillStyle = "#d7b45a";
  context.font = "bold 9px Georgia";
  context.textAlign = "center";
  context.fillText(
    "JADE PLATFORM",
    movablePlatform.x + movablePlatform.width / 2,
    movablePlatform.y - 10
  );
  context.strokeStyle = "rgba(216, 180, 90, 0.55)";
  context.lineWidth = 2;
  for (let x = movablePlatform.x + 14; x < movablePlatform.x + movablePlatform.width; x += 24) {
    line(x, movablePlatform.y + 8, x + 10, movablePlatform.y + 8);
  }

  for (const platform of puzzleState.elevatedPlatforms) {
    context.fillStyle = "#31594f";
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.fillStyle = "#c2a151";
    context.fillRect(platform.x, platform.y, platform.width, 3);
    context.fillStyle = "rgba(183, 218, 185, 0.12)";
    context.fillRect(platform.x + 8, platform.y + 8, platform.width - 16, 4);
  }
}

function drawStoneCracks(stone) {
  context.strokeStyle = "#382d28";
  context.lineWidth = 2;
  context.lineCap = "round";

  if (stone.cracks >= 1) {
    context.beginPath();
    context.moveTo(stone.x + 22, stone.y + 14);
    context.lineTo(stone.x + 35, stone.y + 28);
    context.lineTo(stone.x + 29, stone.y + 39);
    context.stroke();
  }
  if (stone.cracks >= 2) {
    context.beginPath();
    context.moveTo(stone.x + 52, stone.y + 18);
    context.lineTo(stone.x + 43, stone.y + 31);
    context.lineTo(stone.x + 49, stone.y + 43);
    context.stroke();
  }
  if (stone.cracks >= 3) {
    context.beginPath();
    context.moveTo(stone.x + 39, stone.y + 50);
    context.lineTo(stone.x + 31, stone.y + 61);
    context.lineTo(stone.x + 43, stone.y + 72);
    context.stroke();
  }
}

function drawCounterweightSystem(time) {
  if (activeLevel !== 2) {
    return;
  }

  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  for (const pad of counterweightSystem.pressurePads) {
    context.fillStyle = "#263f3b";
    context.fillRect(pad.x, pad.y, pad.width, pad.height);
    context.fillStyle = `rgba(218, 181, 89, ${0.28 + pad.pressure * 0.55})`;
    context.fillRect(
      pad.x + 8,
      pad.y + pad.pressure * 3,
      pad.width - 16,
      5
    );
    context.fillStyle = "#d7b45a";
    context.font = "bold 9px Georgia";
    context.textAlign = "center";
    context.fillText(
      pad.pressure > 0.55 ? "PRESSURE" : "PLATE",
      pad.x + pad.width / 2,
      pad.y - 10
    );
  }

  for (const stone of counterweightSystem.stones) {
    context.fillStyle = "rgba(4, 12, 15, 0.4)";
    context.fillRect(stone.x + 8, 255, stone.width - 16, 215);
    context.strokeStyle = "rgba(197, 174, 115, 0.32)";
    context.lineWidth = 2;
    line(stone.x + 8, 255, stone.x + 8, 470);
    line(stone.x + stone.width - 8, 255, stone.x + stone.width - 8, 470);

    context.fillStyle = "#54615d";
    context.beginPath();
    context.moveTo(stone.x + 10, stone.y + 4);
    context.lineTo(stone.x + stone.width - 10, stone.y);
    context.lineTo(stone.x + stone.width, stone.y + 22);
    context.lineTo(stone.x + stone.width - 7, stone.y + stone.height);
    context.lineTo(stone.x + 9, stone.y + stone.height - 4);
    context.lineTo(stone.x, stone.y + 24);
    context.closePath();
    context.fill();

    context.fillStyle = `rgba(183, 206, 181, ${0.12 + pulse * 0.08})`;
    context.fillRect(
      stone.x + 12,
      stone.y + 12,
      stone.width - 24,
      10
    );
    drawStoneCracks(stone);

    context.fillStyle = stone.hitCooldown > 0 ? "#dc846f" : "#d7b45a";
    context.font = "bold 9px Georgia";
    context.textAlign = "center";
    context.fillText(
      `CRACKS ${stone.cracks}/3`,
      stone.x + stone.width / 2,
      stone.y - 10
    );
  }

  context.fillStyle = "#d7b45a";
  context.font = "bold 12px Georgia";
  context.textAlign = "left";
  context.fillText(
    `COUNTERWEIGHT DAMAGE ${counterweightSystem.damage}/${counterweightSystem.failureLimit}`,
    700,
    158
  );
  for (let index = 0; index < counterweightSystem.failureLimit; index += 1) {
    const active = index < counterweightSystem.damage;
    circle(
      708 + index * 26,
      178,
      8,
      active ? "#dc846f" : "#2f4541",
      active ? "#e6c778" : "#61736d",
      1
    );
  }
}

function drawLevelTwoPlatforms() {
  for (const platform of levelTwoPlatforms) {
    context.fillStyle = "#31594f";
    context.fillRect(
      platform.x,
      platform.y,
      platform.width,
      platform.height
    );
    context.fillStyle = "#d7b45a";
    context.fillRect(
      platform.x,
      platform.y,
      platform.width,
      3
    );
    context.fillStyle = "rgba(183, 218, 185, 0.12)";
    context.fillRect(
      platform.x + 8,
      platform.y + 8,
      platform.width - 16,
      4
    );
  }
}

function drawLevelTwoAssembly(time) {
  const assembly = levelTwoAssembly;
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  const baseX = assembly.x;
  const baseY = assembly.y;

  context.save();
  const glow = createRadialGradient(
    baseX + 195,
    baseY + 90,
    4,
    baseX + 195,
    baseY + 90,
    210,
    [
      [0, `rgba(224, 190, 104, ${0.12 + pulse * 0.08})`],
      [1, "rgba(224, 190, 104, 0)"],
    ]
  );
  context.fillStyle = glow;
  context.fillRect(baseX - 24, baseY - 30, 440, 270);

  roundedRect(
    baseX,
    baseY,
    assembly.width,
    assembly.height,
    14,
    "#2f5b50",
    "#9fc3a7",
    2
  );
  roundedRect(
    baseX + 12,
    baseY + 12,
    assembly.width - 24,
    assembly.height - 24,
    10,
    "#17352f",
    "#d2ad57",
    2
  );

  context.fillStyle = "#d7b45a";
  context.font = "bold 12px Georgia";
  context.textAlign = "left";
  context.fillText("IMPERIAL JADE ASSEMBLY", baseX + 24, baseY + 28);

  for (let index = 0; index < assembly.strips.length; index += 1) {
    const strip = assembly.strips[index];
    const stripY = baseY + 58 + index * 44;
    const selected = index === assembly.selectedStrip;
    const nodeA = baseX + 52;
    const nodeB = baseX + assembly.width - 52;
    const controlY = stripY - strip.bend * 0.55;

    context.strokeStyle = selected
      ? "#f2d270"
      : "rgba(216, 180, 90, 0.38)";
    context.lineWidth = selected ? 3 : 2;
    context.beginPath();
    context.moveTo(nodeA, stripY);
    context.quadraticCurveTo(
      baseX + assembly.width / 2,
      controlY,
      nodeB,
      stripY
    );
    context.stroke();

    context.strokeStyle = strip.color;
    context.lineWidth = selected ? 9 : 7;
    context.beginPath();
    context.moveTo(nodeA, stripY + 7);
    context.quadraticCurveTo(
      baseX + assembly.width / 2,
      controlY + 7,
      nodeB,
      stripY + 7
    );
    context.stroke();

    circle(nodeA, stripY, 10, "#163b36", "#d7b45a", 2);
    circle(nodeB, stripY, 10, "#163b36", "#d7b45a", 2);

    context.fillStyle = selected ? "#f2d270" : "#c8d2c3";
    context.font = "bold 11px Georgia";
    context.textAlign = "left";
    context.fillText(
      `${selected ? "> " : ""}${strip.name}`,
      baseX + 24,
      stripY + 4
    );
    context.textAlign = "right";
    context.fillText(
      `${Math.round(strip.temperature)} C / ${Math.round(strip.bend)} DEG`,
      baseX + assembly.width - 24,
      stripY + 4
    );
  }

  context.fillStyle = "rgba(220, 230, 213, 0.76)";
  context.font = "10px Georgia";
  context.textAlign = "center";
  context.fillText(
    "X: SELECT STRIP   H / C: HEAT / COOL   Q / E: ADJUST ANGLE",
    baseX + assembly.width / 2,
    baseY + assembly.height - 18
  );
  context.restore();
}

function drawLevelTwoLatches() {
  const panelX = 340;
  const panelY = 470;
  const panelWidth = 390;
  const panelHeight = 125;

  roundedRect(
    panelX,
    panelY,
    panelWidth,
    panelHeight,
    10,
    "rgba(10, 28, 29, 0.92)",
    "#9bb69f",
    2
  );
  context.fillStyle = "#d7b45a";
  context.font = "bold 11px Georgia";
  context.textAlign = "left";
  context.fillText("REQUIRED CIRCUIT LATCHES", panelX + 14, panelY + 18);

  for (let index = 0; index < levelTwoLatches.length; index += 1) {
    const latch = levelTwoLatches[index];
    const rowY = panelY + 38 + index * 20;
    const isNext = index === levelTwo.nextLatchIndex;
    const activeColor = latch.activated ? "#67d69b" : "#af6658";
    const feedbackScale =
      latch.activated && latch.feedback > 0
        ? 1 + latch.feedback * 0.55
        : 1;

    context.save();
    context.translate(panelX + 24, rowY);
    context.scale(feedbackScale, feedbackScale);
    circle(0, 0, 6, activeColor, "#d5c890", 1);
    context.restore();

    context.fillStyle = latch.activated
      ? "#9be1b7"
      : isNext
        ? "#f2d270"
        : "#c7c5b2";
    context.font = "bold 10px Georgia";
    context.fillText(latch.name, panelX + 38, rowY + 4);
    context.fillStyle = "rgba(220, 230, 213, 0.72)";
    context.font = "10px Georgia";
    context.fillText(
      `STRIP ${levelTwoAssembly.strips[latch.stripIndex].name}`,
      panelX + 96,
      rowY + 4
    );
    context.fillText(
      `${latch.targetTemperature} C / ${latch.targetAngle} DEG`,
      panelX + 166,
      rowY + 4
    );
    context.fillStyle = latch.activated ? "#69d89d" : "#dc8474";
    context.font = "bold 10px Georgia";
    context.textAlign = "right";
    context.fillText(
      latch.activated ? "ACTIVE" : isNext ? "NEXT" : "LOCKED",
      panelX + panelWidth - 12,
      rowY + 4
    );
    context.textAlign = "left";
  }

}

function drawLevelTwoExit() {
  const exitSwitch = levelTwo.exitSwitch;
  const exitGate = levelTwo.exitGate;
  const isReady =
    levelTwo.nextLatchIndex >= levelTwoLatches.length;
  const activeColor =
    levelTwo.exitSwitchActive ? "#67d69b" : "#9e674b";

  context.save();
  context.translate(exitSwitch.x, exitSwitch.y);
  roundedRect(0, 0, 42, 54, 8, "#17352f", "#d2ad57", 2);
  circle(21, 27, 11, activeColor, "#d8c17a", 2);
  context.fillStyle = levelTwo.exitSwitchActive
    ? "#d7f1c8"
    : "#e0a078";
  context.fillRect(17, 17, 8, 20);
  context.fillStyle = "#d7b45a";
  context.font = "bold 9px Georgia";
  context.textAlign = "center";
  context.fillText(isReady ? "EXIT" : "LOCKED", 21, 68);
  context.restore();

  if (exitGate.open) {
    context.fillStyle = "rgba(224, 195, 104, 0.42)";
    context.fillRect(exitGate.x, exitGate.y + exitGate.height - 5, exitGate.width, 5);
    context.fillStyle = "#69d69b";
    context.fillRect(exitGate.x, exitGate.y + exitGate.height - 8, exitGate.width, 3);
  } else {
    context.fillStyle = "#1d3b37";
    context.fillRect(exitGate.x, exitGate.y, exitGate.width, exitGate.height);
    context.strokeStyle = "#d7b45a";
    context.lineWidth = 3;
    for (let x = exitGate.x + 5; x < exitGate.x + exitGate.width; x += 8) {
      line(x, exitGate.y + 4, x, exitGate.y + exitGate.height - 4);
    }
  }
  context.fillStyle = "#d7b45a";
  context.font = "bold 10px Georgia";
  context.textAlign = "center";
  context.fillText("FINAL EXIT", exitGate.x + exitGate.width / 2, exitGate.y - 14);
}

function drawWindSystem(time) {
  if (activeLevel !== 2) {
    return;
  }

  const indicatorX = 1010;
  const indicatorY = 118;
  const direction = windSystem.direction;
  const strengthRatio = windSystem.strength / 190;
  const gustAlpha = windSystem.gustActive ? 0.55 + strengthRatio * 0.45 : 0.18;

  roundedRect(
    indicatorX - 82,
    indicatorY - 34,
    164,
    68,
    10,
    "rgba(8, 20, 24, 0.78)",
    "#738d7d",
    1
  );
  context.fillStyle = "#d7b45a";
  context.font = "bold 11px Georgia";
  context.textAlign = "center";
  context.fillText(
    windSystem.gustActive ? "WIND GUST" : "WIND CALM",
    indicatorX,
    indicatorY - 12
  );

  context.strokeStyle = `rgba(186, 220, 212, ${gustAlpha})`;
  context.lineWidth = 3;
  context.lineCap = "round";
  for (let row = 0; row < 3; row += 1) {
    const startX = indicatorX - direction * 42;
    const endX = indicatorX + direction * 42;
    const y = indicatorY + row * 9;
    context.beginPath();
    context.moveTo(startX, y);
    context.quadraticCurveTo(
      indicatorX,
      y - 8 + row * 2,
      endX,
      y
    );
    context.stroke();
  }

  context.fillStyle = `rgba(215, 180, 90, ${0.25 + strengthRatio * 0.65})`;
  context.fillRect(
    indicatorX - 46,
    indicatorY + 23,
    92 * strengthRatio,
    4
  );

  const tokenCount = windTokens.filter((token) => token.collected).length;
  context.fillStyle = "#d7b45a";
  context.font = "bold 10px Georgia";
  context.fillText(
    `TOKENS ${tokenCount}/${windTokens.length}`,
    indicatorX,
    indicatorY + 48
  );

  for (const token of windTokens) {
    if (token.collected) {
      continue;
    }

    const floatY = Math.sin(time * 0.004 + token.x) * 4;
    context.save();
    context.translate(token.x + token.width / 2, token.y + floatY);
    context.rotate(time * 0.001);
    context.fillStyle = "#b9d7c3";
    context.strokeStyle = "#d7b45a";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -10);
    context.lineTo(9, 0);
    context.lineTo(0, 10);
    context.lineTo(-9, 0);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }

  for (const ledge of windLedges) {
    context.fillStyle = "#31594f";
    context.fillRect(ledge.x, ledge.y, ledge.width, 16);
    context.fillStyle = "#d7b45a";
    context.fillRect(ledge.x, ledge.y, ledge.width, 3);
    context.fillStyle = ledge.guarded ? "#69d69b" : "#dc846f";
    context.font = "bold 9px Georgia";
    context.textAlign = "center";
    context.fillText(
      ledge.guarded ? "GUARD" : "UNGUARD",
      ledge.x + ledge.width / 2,
      ledge.y - 8
    );
    if (ledge.guarded) {
      context.fillStyle = "#d7b45a";
      context.fillRect(ledge.guardX - 4, ledge.y - 38, 8, 38);
      context.fillRect(ledge.guardX - 10, ledge.y - 38, 20, 6);
    }
  }
}

function drawGateSwitch(time) {
  const gateSwitch = puzzleState.gateSwitch;
  const sunLatch = circuitLatches[2];
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  const isReady = sunLatch.activated;
  const activeColor = gateSwitch.active ? "#6cdda2" : "#9e674b";

  context.save();
  context.translate(gateSwitch.x, gateSwitch.y);
  const glow = createRadialGradient(21, 27, 2, 21, 27, 45, [
    [0, `rgba(215, 180, 90, ${isReady ? 0.18 + pulse * 0.12 : 0.08})`],
    [1, "rgba(215, 180, 90, 0)"],
  ]);
  context.fillStyle = glow;
  context.fillRect(-24, -18, 90, 90);
  roundedRect(0, 0, 42, 54, 8, "#17352f", "#d2ad57", 2);
  circle(21, 27, 11, activeColor, "#d8c17a", 2);
  context.fillStyle = gateSwitch.active ? "#d7f1c8" : "#e0a078";
  context.fillRect(17, 17, 8, 20);
  context.fillStyle = "#d7b45a";
  context.font = "bold 9px Georgia";
  context.textAlign = "center";
  context.fillText(isReady ? "GATE" : "LOCKED", 21, 68);
  context.restore();
}

function drawGate() {
  const gate =
    activeLevel === 1
      ? puzzleState.gate
      : levelTwo.exitGate;
  if (gate.open) {
    context.fillStyle = "rgba(224, 195, 104, 0.42)";
    context.fillRect(gate.x, gate.y + gate.height - 5, gate.width, 5);
    context.fillStyle = "#69d69b";
    context.fillRect(gate.x, gate.y + gate.height - 8, gate.width, 3);
    return;
  }

  context.fillStyle = "#1d3b37";
  context.fillRect(gate.x, gate.y, gate.width, gate.height);
  context.strokeStyle = "#d7b45a";
  context.lineWidth = 3;
  for (let x = gate.x + 5; x < gate.x + gate.width; x += 8) {
    line(x, gate.y + 4, x, gate.y + gate.height - 4);
  }
  context.fillStyle = "#d8c17a";
  context.fillRect(gate.x - 4, gate.y - 4, gate.width + 8, 8);
  context.fillStyle = "#d7b45a";
  context.font = "bold 10px Georgia";
  context.textAlign = "center";
  context.fillText("EXIT", gate.x + gate.width / 2, gate.y - 14);
}

function resetPlayer() {
  player.x = PLAYER_SPAWN_X;
  player.y = PLAYER_SPAWN_Y;
  player.velocityX = 0;
  player.velocityY = 0;
  player.facing = 1;
  player.grounded = true;
  player.state = "idle";
  player.stateTime = 0;
  player.landingTimer = 0;
  player.failed = false;
}

function resetGame() {
  player.health = 3;
  thermalBridge.active = false;
  bimetallicAssembly.temperatureA = 18;
  bimetallicAssembly.temperatureB = 82;
  bimetallicAssembly.angleOffset = 0;
  bimetallicAssembly.bend = 0;
  bimetallicAssembly.targetBend = 0;
  thermalControl.active = false;
  thermalControl.mode = "heating";
  input.heat = false;
  input.cool = false;
  for (const latch of circuitLatches) {
    latch.activated = false;
    latch.feedback = 0;
  }
  puzzleState.hiddenPlatform.revealed = false;
  puzzleState.movablePlatform.y = 410;
  puzzleState.movablePlatform.targetY = 410;
  puzzleState.gateSwitch.active = false;
  puzzleState.gate.open = false;
  levelOne.completed = false;
  levelOne.stage = 0;
  levelOne.nextLatchIndex = 0;
  interfaceState.paused = false;
  interfaceState.state = "playing";
  resetCounterweightSystem();
  resetLevelTwoAssembly();
  resetPlayer();
}

function drawStartingMarker(time) {
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  context.save();
  context.translate(PLAYER_SPAWN_X + PLAYER_WIDTH / 2, 486);
  context.strokeStyle = `rgba(215, 180, 90, ${0.35 + pulse * 0.35})`;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, 0, 26 + pulse * 4, Math.PI, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#d7b45a";
  context.font = "bold 10px Georgia";
  context.textAlign = "center";
  context.fillText("START", 0, -35);
  context.restore();
}

function getActivePlatforms() {
  if (activeLevel === 2) {
    const activePlatforms = [...platforms, ...levelTwoPlatforms];
    if (levelTwoAssembly.bridgeActive) {
      activePlatforms.push(thermalBridge);
    }
    return activePlatforms;
  }

  const activePlatforms = [...platforms, ...puzzleState.elevatedPlatforms];
  if (thermalBridge.active) {
    activePlatforms.push(thermalBridge);
  }
  if (puzzleState.hiddenPlatform.revealed) {
    activePlatforms.push(puzzleState.hiddenPlatform);
  }
  activePlatforms.push(puzzleState.movablePlatform);
  return activePlatforms;
}

function resolvePlayerPlatformSides(previousX) {
  const playerRect = getPlayerRect();
  for (const platform of getActivePlatforms()) {
    if (!rectanglesOverlap(playerRect, platform)) {
      continue;
    }

    const previousRight = previousX + player.width;
    const previousLeft = previousX;
    if (previousRight <= platform.x + 6) {
      player.x = platform.x - player.width;
      player.velocityX = 0;
    } else if (previousLeft >= platform.x + platform.width - 6) {
      player.x = platform.x + platform.width;
      player.velocityX = 0;
    }
  }
}

function loseHealth() {
  player.health -= 1;
  if (player.health <= 0) {
    player.health = 0;
    player.failed = true;
    interfaceState.state = "game-over";
    player.state = "dead";
    player.velocityX = 0;
    player.velocityY = 0;
    return;
  }
  resetPlayer();
}

function isOverlappingPlatform(previousBottom, currentBottom) {
  const activePlatforms = getActivePlatforms();
  return activePlatforms.some((platform) => {
    const horizontalOverlap =
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width;
    const crossedPlatformTop =
      previousBottom <= platform.y + 8 &&
      currentBottom >= platform.y;
    return horizontalOverlap && crossedPlatformTop;
  });
}

function updatePlayer(deltaTime) {
  if (player.failed) {
    return;
  }

  const moveDirection =
    (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const targetVelocity = moveDirection * PLAYER_SPEED;
  const response = moveDirection === 0 ? 10 : 14;
  player.velocityX +=
    (targetVelocity - player.velocityX) *
    Math.min(1, deltaTime * response);

  if (moveDirection !== 0) {
    player.facing = moveDirection;
  }

  player.stepTimer -= deltaTime;
  if (
    player.grounded &&
    Math.abs(player.velocityX) > 70 &&
    player.stepTimer <= 0
  ) {
    playMovementSound();
    player.stepTimer = 0.26;
  }

  if (input.jumpQueued && player.grounded) {
    player.velocityY = -PLAYER_JUMP_SPEED;
    player.grounded = false;
    player.state = "jump";
    player.stateTime = 0;
    playJumpSound();
    spawnVisualEffect(
      player.x + player.width / 2,
      player.y + player.height,
      "rgba(188, 219, 185, 1)",
      7,
      0.7
    );
  }
  input.jumpQueued = false;

  const previousX = player.x;
  const previousBottom = player.y + player.height;
  player.x += player.velocityX * deltaTime;
  player.x = Math.max(0, Math.min(GAME_WIDTH - player.width, player.x));
  resolvePlayerPlatformSides(previousX);

  const gate =
    activeLevel === 1
      ? puzzleState.gate
      : levelTwo.exitGate;
  const verticalOverlap =
    player.y < gate.y + gate.height &&
    player.y + player.height > gate.y;
  if (!gate.open && verticalOverlap) {
    const previousRight = previousX + player.width;
    const currentRight = player.x + player.width;
    const previousLeft = previousX;
    const currentLeft = player.x;
    if (
      player.velocityX > 0 &&
      previousRight <= gate.x &&
      currentRight > gate.x
    ) {
      player.x = gate.x - player.width;
      player.velocityX = 0;
    } else if (
      player.velocityX < 0 &&
      previousLeft >= gate.x + gate.width &&
      currentLeft < gate.x + gate.width
    ) {
      player.x = gate.x + gate.width;
      player.velocityX = 0;
    }
  }

  player.velocityY += PLAYER_GRAVITY * deltaTime;
  player.y += player.velocityY * deltaTime;

  const currentBottom = player.y + player.height;
  player.grounded = false;

  if (player.velocityY >= 0 && isOverlappingPlatform(previousBottom, currentBottom)) {
    const activePlatforms = getActivePlatforms();
    const landingPlatform = activePlatforms.find((platform) => {
      const horizontalOverlap =
        player.x + player.width > platform.x &&
        player.x < platform.x + platform.width;
      return (
        horizontalOverlap &&
        previousBottom <= platform.y + 8 &&
        currentBottom >= platform.y
      );
    });
    if (landingPlatform) {
      const wasAirborne = player.velocityY > 0;
      player.y = landingPlatform.y - player.height;
      player.velocityY = 0;
      player.grounded = true;
      player.state = "land";
      player.stateTime = 0;
      player.landingTimer = 0.16;
      if (wasAirborne) {
        playLandingSound();
        spawnVisualEffect(
          player.x + player.width / 2,
          player.y + player.height,
          "rgba(215, 180, 90, 1)",
          9,
          0.8
        );
      }
    }
  }

  if (player.y > GAME_HEIGHT + 80) {
    loseHealth();
    return;
  }

  player.stateTime += deltaTime;
  if (player.landingTimer > 0) {
    player.landingTimer -= deltaTime;
    if (player.landingTimer <= 0) {
      player.state = Math.abs(player.velocityX) > 20 ? "walk" : "idle";
    }
  } else if (!player.grounded) {
    player.state = player.velocityY < 0 ? "jump" : "fall";
  } else if (Math.abs(player.velocityX) > 20) {
    player.state = "walk";
  } else {
    player.state = "idle";
  }
}

function drawPlayer(time) {
  const walkingCycle =
    player.state === "walk" ? Math.sin(time * 0.014) : 0;
  const idleBob =
    player.state === "idle" ? Math.sin(time * 0.004) * 2 : 0;
  const landingProgress =
    player.state === "land"
      ? Math.min(1, player.stateTime / 0.16)
      : 1;
  const squash =
    player.state === "land"
      ? 0.78 + 0.22 * landingProgress
      : 1;

  context.save();
  context.fillStyle = "rgba(3, 12, 15, 0.42)";
  context.beginPath();
  context.ellipse(
    player.x + player.width / 2,
    486,
    player.grounded ? 29 : 22,
    player.grounded ? 7 : 4,
    0,
    0,
    Math.PI * 2
  );
  context.fill();

  context.translate(
    player.x + player.width / 2,
    player.y + player.height + idleBob
  );
  context.scale(player.facing, squash);

  const legSwing =
    player.state === "walk" ? walkingCycle * 9 : 0;
  const jumpTuck =
    player.state === "jump" ? -7 : player.state === "fall" ? 8 : 0;

  context.strokeStyle = "#173630";
  context.lineWidth = 10;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-8, -28);
  context.lineTo(-10 + legSwing, -7 + jumpTuck);
  context.moveTo(8, -28);
  context.lineTo(10 - legSwing, -7 - jumpTuck);
  context.stroke();

  context.strokeStyle = "#d3ac53";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(-11 + legSwing, -7 + jumpTuck);
  context.lineTo(-17 + legSwing, -2 + jumpTuck);
  context.moveTo(11 - legSwing, -7 - jumpTuck);
  context.lineTo(17 - legSwing, -2 - jumpTuck);
  context.stroke();

  roundedRect(-19, -68, 38, 43, 9, "#315e55", "#90b9a2", 2);
  context.fillStyle = "#c79b47";
  context.fillRect(-19, -48, 38, 7);
  context.fillStyle = "#ebcb73";
  context.fillRect(-19, -48, 38, 2);

  context.strokeStyle = "#4b7769";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(-16, -63);
  context.lineTo(-27, -45 + legSwing * 0.25);
  context.moveTo(16, -63);
  context.lineTo(27, -45 - legSwing * 0.25);
  context.stroke();

  context.fillStyle = "#d8b476";
  circle(-27, -43 + legSwing * 0.25, 5, "#d8b476");
  circle(27, -43 - legSwing * 0.25, 5, "#d8b476");

  circle(0, -81, 16, "#d8b476", "#f2d39a", 2);
  context.fillStyle = "#172725";
  context.beginPath();
  context.arc(0, -85, 17, Math.PI, Math.PI * 2);
  context.fill();
  context.fillStyle = "#d7b65b";
  context.fillRect(-17, -86, 34, 5);
  context.fillStyle = "#efcf72";
  context.fillRect(-13, -88, 26, 3);

  context.fillStyle = "#172725";
  circle(-6, -81, 1.7, "#172725");
  circle(6, -81, 1.7, "#172725");
  context.restore();
}

function drawHud() {
  if (interfaceState.state !== "playing") {
    return;
  }

  drawPolishedHud();
  return;

  if (activeLevel === 2) {
    drawLevelTwoHud();
    return;
  }

  function drawGameTitle() {
    roundedRect(260, 26, 340, 50, 10, "rgba(8, 20, 24, 0.82)", "#738d7d", 1);
    context.fillStyle = "#d8c07c";
    context.font = "bold 17px Georgia";
    context.textAlign = "left";
    context.fillText("IMPERIAL JADE TERRACE", 280, 48);
    context.fillStyle = "rgba(220, 229, 213, 0.72)";
    context.font = "11px Georgia";
    context.fillText(
      activeLevel === 1
        ? "LEVEL 1 - BEGINNER GARDEN"
        : "LEVEL 2 - IMPERIAL PRESSURE GARDEN",
      280,
      66
    );
  }

  function drawMeter(x, y, width, label, value, maxValue, color) {
    context.fillStyle = "#d8c07c";
    context.font = "bold 10px Georgia";
    context.textAlign = "left";
    context.fillText(label, x, y);
    roundedRect(x, y + 6, width, 10, 5, "#263d3a", "#738d7d", 1);
    const ratio = Math.max(0, Math.min(1, value / maxValue));
    context.fillStyle = color;
    context.fillRect(x + 2, y + 8, (width - 4) * ratio, 6);
    context.fillStyle = "rgba(220, 229, 213, 0.78)";
    context.font = "10px Georgia";
    context.textAlign = "right";
    context.fillText(`${Math.round(value)} / ${maxValue}`, x + width, y);
  }

  function drawPolishedHud() {
    drawGameTitle();
    drawInterfaceButton(
      interfaceState.pauseButton,
      interfaceState.paused ? "RESUME" : "PAUSE",
      "#d7b45a"
    );
    drawInterfaceButton(
      interfaceState.restartButton,
      "RESTART",
      "#78b891"
    );

    const panelX = 28;
    const panelY = 96;
    const panelWidth = 260;
    const panelHeight = 118;
    roundedRect(
      panelX,
      panelY,
      panelWidth,
      panelHeight,
      10,
      "rgba(8, 20, 24, 0.82)",
      "#738d7d",
      1
    );
    context.fillStyle = "#d8c07c";
    context.font = "bold 13px Georgia";
    context.textAlign = "left";
    context.fillText("THERMAL STATUS", panelX + 18, panelY + 22);

    if (activeLevel === 1) {
      drawMeter(
        panelX + 18,
        panelY + 38,
        224,
        "TEMPERATURE",
        bimetallicAssembly.temperatureA,
        MAX_TEMPERATURE,
        "#d5a64e"
      );
      drawMeter(
        panelX + 18,
        panelY + 68,
        224,
        "STRIP ANGLE",
        Math.abs(bimetallicAssembly.bend),
        MAX_BEND_ANGLE,
        "#70b891"
      );
      context.fillStyle = "#d7b45a";
      context.font = "bold 10px Georgia";
      context.fillText(
        `LATCHES ${circuitLatches.filter((latch) => latch.activated).length}/3`,
        panelX + 18,
        panelY + 104
      );
    } else {
      const selectedStrip =
        levelTwoAssembly.strips[levelTwoAssembly.selectedStrip];
      drawMeter(
        panelX + 18,
        panelY + 38,
        224,
        `${selectedStrip.name} TEMPERATURE`,
        selectedStrip.temperature,
        MAX_TEMPERATURE,
        "#d5a64e"
      );
      drawMeter(
        panelX + 18,
        panelY + 68,
        224,
        "STRIP ANGLE",
        Math.abs(selectedStrip.bend),
        MAX_BEND_ANGLE,
        "#70b891"
      );
      context.fillStyle = "#d7b45a";
      context.font = "bold 10px Georgia";
      context.fillText(
        `LATCHES ${levelTwo.nextLatchIndex}/${levelTwoLatches.length}`,
        panelX + 18,
        panelY + 104
      );
      context.fillStyle = "#dc846f";
      context.fillText(
        `COUNTERWEIGHT ${counterweightSystem.damage}/${counterweightSystem.failureLimit}`,
        panelX + 18,
        panelY + 116
      );
    }

    if (activeLevel === 2) {
      const tokenCount =
        windTokens.filter((token) => token.collected).length;
      roundedRect(
        panelX,
        panelY + panelHeight + 10,
        panelWidth,
        88,
        10,
        "rgba(8, 20, 24, 0.82)",
        "#738d7d",
        1
      );
      context.fillStyle = "#d8c07c";
      context.font = "bold 13px Georgia";
      context.textAlign = "left";
      context.fillText("GARDEN STATUS", panelX + 18, panelY + panelHeight + 32);
      context.fillStyle = "#b9d7c3";
      context.font = "bold 11px Georgia";
      context.fillText(
        `TOKENS ${tokenCount}/${windTokens.length}`,
        panelX + 18,
        panelY + panelHeight + 56
      );
      context.fillStyle = "#d7b45a";
      context.fillText(
        windSystem.gustActive
          ? `WIND ${windSystem.direction > 0 ? "RIGHT" : "LEFT"}`
          : "WIND CALM",
        panelX + 18,
        panelY + panelHeight + 78
      );
    }
  }

  roundedRect(28, 26, 205, 58, 10, "rgba(8, 20, 24, 0.78)", "#738d7d", 1);
  context.fillStyle = "#d8c07c";
  context.font = "bold 15px Georgia";
  context.textAlign = "left";
  context.fillText("JADE GUARDIAN", 45, 50);

  for (let index = 0; index < 3; index += 1) {
    const active = index < player.health;
    circle(
      50 + index * 30,
      69,
      8,
      active ? "#63b887" : "#263c3b",
      active ? "#d1d79a" : "#4d615d",
      1
    );
  }

  context.fillStyle = "rgba(220, 229, 213, 0.64)";
  context.font = "14px Georgia";
  context.textAlign = "right";
  context.fillText("A / D  MOVE    W / SPACE  JUMP", GAME_WIDTH - 32, 48);
  context.fillStyle = "rgba(220, 229, 213, 0.64)";
  context.font = "14px Georgia";
  context.fillText("MOUSE: ACTIVATE THERMAL BRIDGE", GAME_WIDTH - 32, 72);
  context.fillText("Q / E OR WHEEL: ADJUST STRIP ANGLE", GAME_WIDTH - 32, 96);
  context.fillText("H / C: HEAT / COOL CURRENT NODE", GAME_WIDTH - 32, 120);
  context.fillText("G / MOUSE: TOGGLE GATE SWITCH", GAME_WIDTH - 32, 144);

  roundedRect(
    28,
    96,
    260,
    108,
    10,
    "rgba(8, 20, 24, 0.78)",
    "#738d7d",
    1
  );
  context.fillStyle = "#d8c07c";
  context.font = "bold 14px Georgia";
  context.textAlign = "left";
  context.fillText("LEVEL 1 - BEGINNER GARDEN", 45, 120);
  context.fillStyle = "rgba(220, 229, 213, 0.76)";
  context.font = "12px Georgia";

  const tutorialSteps = [
    "1. Heat to 45 C / match -43 DEG.",
    "2. Heat to 70 C / match -14 DEG.",
    "3. Heat to 90 C / match 9 DEG.",
    "4. Toggle G to open the garden gate.",
    "5. Cross the garden gate.",
    "LEVEL COMPLETE",
  ];
  context.fillText(
    tutorialSteps[levelOne.stage],
    45,
    145
  );
  context.fillStyle = "#d7b45a";
  context.font = "bold 11px Georgia";
  context.fillText(
    `${circuitLatches.filter((latch) => latch.activated).length}/3 LATCHES`,
    45,
    175
  );
}

function drawInterfaceButton(rect, label, accentColor) {
  roundedRect(
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    8,
    "rgba(8, 20, 24, 0.88)",
    accentColor,
    2
  );
  context.fillStyle = accentColor;
  context.font = "bold 11px Georgia";
  context.textAlign = "center";
  context.fillText(label, rect.x + rect.width / 2 + 10, rect.y + 24);

  context.fillStyle = accentColor;
  if (label === "PAUSE") {
    context.fillRect(rect.x + 13, rect.y + 12, 4, 14);
    context.fillRect(rect.x + 20, rect.y + 12, 4, 14);
  } else if (label === "RESUME") {
    context.beginPath();
    context.moveTo(rect.x + 13, rect.y + 11);
    context.lineTo(rect.x + 13, rect.y + 27);
    context.lineTo(rect.x + 27, rect.y + 19);
    context.closePath();
    context.fill();
  } else if (label === "RESTART") {
    context.strokeStyle = accentColor;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(rect.x + 20, rect.y + 19, 8, 0.45, Math.PI * 1.65);
    context.stroke();
    context.beginPath();
    context.moveTo(rect.x + 13, rect.y + 11);
    context.lineTo(rect.x + 13, rect.y + 18);
    context.lineTo(rect.x + 20, rect.y + 18);
    context.stroke();
  }
}

function drawPauseOverlay() {
  if (!interfaceState.paused) {
    return;
  }

  context.fillStyle = "rgba(3, 10, 13, 0.72)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(430, 280, 420, 160, 18, "rgba(15, 32, 31, 0.96)", "#c9a95a", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 36px Georgia";
  context.textAlign = "center";
  context.fillText("GAME PAUSED", 640, 350);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("Press P or Resume to continue.", 640, 392);
}

function drawMenuOverlay() {
  if (interfaceState.state !== "menu") {
    return;
  }
  context.fillStyle = "rgba(3, 10, 13, 0.78)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(335, 155, 610, 410, 22, "rgba(15, 32, 31, 0.97)", "#c9a95a", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 46px Georgia";
  context.textAlign = "center";
  context.fillText("IMPERIAL JADE TERRACE", 640, 245);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("Master thermal circuits across two garden levels.", 640, 292);
  context.fillStyle = "rgba(220, 229, 213, 0.72)";
  context.font = "15px Georgia";
  context.fillText("A / D or arrows: move    W / Space: jump", 640, 330);
  context.fillText("H / C: heat / cool    X: select strip", 640, 355);
  drawInterfaceButton(menuButtons.play, "PLAY LEVEL 1", "#78b891");
  drawInterfaceButton(menuButtons.levels, "LEVEL SELECT", "#d7b45a");
}

function drawLevelSelectionOverlay() {
  if (interfaceState.state !== "level-selection") {
    return;
  }
  context.fillStyle = "rgba(3, 10, 13, 0.78)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(290, 155, 700, 410, 22, "rgba(15, 32, 31, 0.97)", "#c9a95a", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 38px Georgia";
  context.textAlign = "center";
  context.fillText("SELECT A GARDEN LEVEL", 640, 238);
  context.fillStyle = "#c8d2c3";
  context.font = "16px Georgia";
  context.fillText("Level 1 teaches thermal control.", 500, 385);
  context.fillText("Level 2 combines all mechanics.", 780, 385);
  drawInterfaceButton(menuButtons.levelOne, "LEVEL 1", "#78b891");
  drawInterfaceButton(menuButtons.levelTwo, "LEVEL 2", "#d7b45a");
  drawInterfaceButton(menuButtons.back, "BACK", "#9cae9f");
}

function drawVictoryOverlay() {
  if (interfaceState.state !== "victory") {
    return;
  }
  context.fillStyle = "rgba(3, 10, 13, 0.78)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(350, 245, 580, 230, 18, "rgba(15, 32, 31, 0.96)", "#c9a95a", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 38px Georgia";
  context.textAlign = "center";
  context.fillText("VICTORY", 640, 330);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("Both imperial gardens are restored.", 640, 377);
  context.fillStyle = "#d5b35c";
  context.font = "bold 18px Georgia";
  context.fillText("PRESS R OR ENTER FOR MAIN MENU", 640, 424);
}

function drawGameOverOverlay() {
  if (interfaceState.state !== "game-over") {
    return;
  }
  context.fillStyle = "rgba(3, 10, 13, 0.78)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(350, 245, 580, 230, 18, "rgba(15, 32, 31, 0.96)", "#dc846f", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 38px Georgia";
  context.textAlign = "center";
  context.fillText("GAME OVER", 640, 330);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("The garden challenge has failed.", 640, 377);
  context.fillStyle = "#d5b35c";
  context.font = "bold 18px Georgia";
  context.fillText("PRESS R TO RESTART    ENTER FOR MENU", 640, 424);
}

function drawEndStateActions() {
  if (
    interfaceState.state !== "level-completed" &&
    interfaceState.state !== "game-over" &&
    interfaceState.state !== "victory"
  ) {
    return;
  }
  drawInterfaceButton(
    menuButtons.endRestart,
    "RESTART",
    "#78b891"
  );
  drawInterfaceButton(
    menuButtons.endMenu,
    "MAIN MENU",
    "#d7b45a"
  );
}

function drawLevelTwoHud() {
  roundedRect(28, 26, 260, 58, 10, "rgba(8, 20, 24, 0.78)", "#738d7d", 1);
  context.fillStyle = "#d8c07c";
  context.font = "bold 15px Georgia";
  context.textAlign = "left";
  context.fillText("LEVEL 2 - STONE COUNTERWEIGHTS", 45, 50);
  context.fillStyle = "rgba(220, 229, 213, 0.75)";
  context.font = "12px Georgia";
  context.fillText("Stand on a plate. Avoid the falling stone.", 45, 70);

  roundedRect(28, 96, 260, 86, 10, "rgba(8, 20, 24, 0.78)", "#738d7d", 1);
  context.fillStyle = "#d8c07c";
  context.font = "bold 14px Georgia";
  context.fillText("COUNTERWEIGHT SYSTEM", 45, 120);
  context.fillStyle = "rgba(220, 229, 213, 0.76)";
  context.font = "12px Georgia";
  context.fillText("Pressure plates activate stone movement.", 45, 145);
  context.fillText("Three impacts fail the stage.", 45, 165);

  context.fillStyle = "rgba(220, 229, 213, 0.64)";
  context.font = "14px Georgia";
  context.textAlign = "right";
  context.fillText("A / D  MOVE    W / SPACE  JUMP", GAME_WIDTH - 32, 48);
  context.fillText("1: LEVEL 1    2: LEVEL 2    R: RESET", GAME_WIDTH - 32, 72);
  context.fillText("WIND PUSHES TOKENS ONLY", GAME_WIDTH - 32, 96);
  context.fillText(
    `LATCHES ${levelTwo.nextLatchIndex}/${levelTwoLatches.length}`,
    GAME_WIDTH - 32,
    120
  );
  context.fillText(
    "ACTIVATE ALL LATCHES BEFORE 3 IMPACTS",
    GAME_WIDTH - 32,
    144
  );
  context.fillText(
    `DECISION WINDOW ${Math.ceil(levelTwo.timeRemaining)} S`,
    GAME_WIDTH - 32,
    168
  );

  const stageInstructions = [
    "ROOT: Activate Jade strip.",
    "FORGE: Collect 1 token, activate Ember.",
    "SUN: Collect 2 tokens, activate Sun.",
    "CROWN: Activate Jade again.",
    "FINAL: Activate the exit mechanism.",
    "EXIT: Cross the final garden gate.",
    "LEVEL COMPLETE",
  ];
  context.fillStyle = "#d7b45a";
  context.font = "bold 12px Georgia";
  context.textAlign = "left";
  context.fillText(stageInstructions[levelTwo.stage], 45, 188);
}

function drawLevelComplete() {
  if (interfaceState.state === "level-completed") {
    context.fillStyle = "rgba(3, 10, 13, 0.72)";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    roundedRect(350, 245, 580, 230, 18, "rgba(15, 32, 31, 0.96)", "#c9a95a", 2);
    context.fillStyle = "#e2c470";
    context.font = "bold 38px Georgia";
    context.textAlign = "center";
    context.fillText("LEVEL 1 COMPLETE", 640, 330);
    context.fillStyle = "#c8d2c3";
    context.font = "20px Georgia";
    context.fillText("The Beginner Garden is restored.", 640, 377);
    context.fillStyle = "#d5b35c";
    context.font = "bold 18px Georgia";
    context.fillText("PRESS R TO REPLAY    ENTER FOR MENU", 640, 424);
    return;
  }
  if (!levelOne.completed) {
    return;
  }

  context.fillStyle = "rgba(3, 10, 13, 0.72)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(360, 250, 560, 220, 18, "rgba(15, 32, 31, 0.96)", "#c9a95a", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 36px Georgia";
  context.textAlign = "center";
  context.fillText("BEGINNER GARDEN COMPLETE", 640, 330);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("Temperature and circuit control mastered.", 640, 378);
  context.fillStyle = "#d5b35c";
  context.font = "bold 18px Georgia";
  context.fillText("PRESS R TO REPLAY LEVEL 1", 640, 426);
}

function drawFailure() {
  if (
    interfaceState.state !== "playing" ||
    !player.failed
  ) {
    return;
  }

  context.fillStyle = "rgba(3, 10, 13, 0.78)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(350, 245, 580, 230, 18, "rgba(15, 32, 31, 0.96)", "#c9a95a", 2);

  context.fillStyle = "#e2c470";
  context.font = "bold 38px Georgia";
  context.textAlign = "center";
  context.fillText("THE TERRACE HAS CLAIMED YOU", 640, 330);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("Your jade spirit is depleted.", 640, 377);
  context.fillStyle = "#d5b35c";
  context.font = "bold 18px Georgia";
  context.fillText("PRESS R OR ENTER TO BEGIN AGAIN", 640, 424);
}

function drawCounterweightFailure() {
  if (
    interfaceState.state !== "playing" ||
    !levelTwo.failed
  ) {
    return;
  }

  context.fillStyle = "rgba(3, 10, 13, 0.78)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(350, 245, 580, 230, 18, "rgba(15, 32, 31, 0.96)", "#dc846f", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 38px Georgia";
  context.textAlign = "center";
  context.fillText("IMPERIAL PRESSURE GARDEN FAILED", 640, 330);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText(levelTwo.failureReason, 640, 377);
  context.fillStyle = "#d5b35c";
  context.font = "bold 18px Georgia";
  context.fillText("PRESS R TO RETRY LEVEL 2", 640, 424);
}

function drawLevelTwoComplete() {
  if (
    interfaceState.state !== "playing" ||
    !levelTwo.completed
  ) {
    return;
  }

  context.fillStyle = "rgba(3, 10, 13, 0.72)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  roundedRect(350, 245, 580, 230, 18, "rgba(15, 32, 31, 0.96)", "#c9a95a", 2);
  context.fillStyle = "#e2c470";
  context.font = "bold 38px Georgia";
  context.textAlign = "center";
  context.fillText("IMPERIAL PRESSURE GARDEN COMPLETE", 640, 330);
  context.fillStyle = "#c8d2c3";
  context.font = "20px Georgia";
  context.fillText("All required circuit latches are active.", 640, 377);
  context.fillStyle = "#d5b35c";
  context.font = "bold 18px Georgia";
  context.fillText("PRESS R TO REPLAY LEVEL 2", 640, 424);
}

function render(time) {
  context.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawAtmosphere(time);
  drawDistantPagoda();
  drawJadePlatform();
  drawPit();
  if (activeLevel === 1) {
    drawThermalBridge();
    drawPuzzlePlatforms(time);
    drawGateSwitch(time);
    drawGate();
  } else {
    drawThermalBridge(levelTwoAssembly.bridgeActive);
    drawLevelTwoPlatforms();
    drawLevelTwoExit();
    drawCounterweightSystem(time);
  }
  drawGardenWall();
  drawPavilion();
  drawLantern(312, 420, 0.76, 1);
  drawLantern(970, 420, 0.76, 0.9);
  if (activeLevel === 1) {
    drawThermalMechanism(time);
    drawCircuitLatches();
  } else {
    drawLevelTwoAssembly(time);
    drawLevelTwoLatches();
  }
  drawBambooCluster(155, 588, false);
  drawBambooCluster(1108, 588, true);
  drawFloweringTree(time);
  drawForegroundPlants(time);
  drawAtmosphericParticles(time);
  drawVisualEffects();
  drawWindSystem(time);
  drawStartingMarker(time);
  drawPlayer(time);
  drawHud();
  drawFailure();
  drawLevelComplete();
  drawCounterweightFailure();
  drawLevelTwoComplete();
  drawPauseOverlay();
  drawMenuOverlay();
  drawLevelSelectionOverlay();
  drawVictoryOverlay();
  drawGameOverOverlay();
  drawEndStateActions();

  context.fillStyle = "rgba(4, 13, 18, 0.18)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function frame(time) {
  const deltaTime =
    previousFrameTime === 0
      ? 0
      : Math.min((time - previousFrameTime) / 1000, 0.033);
  previousFrameTime = time;
  updateVisualEffects(deltaTime);
  updateAudioEffects();
  if (interfaceState.state === "menu" || interfaceState.state === "level-selection") {
    render(time);
    window.requestAnimationFrame(frame);
    return;
  }
  if (
    interfaceState.state === "level-completed" ||
    interfaceState.state === "game-over" ||
    interfaceState.state === "victory"
  ) {
    render(time);
    window.requestAnimationFrame(frame);
    return;
  }
  const isGameplayState =
    interfaceState.state === "playing" &&
    !interfaceState.paused;

  if (isGameplayState) {
    if (activeLevel === 1) {
      updateBimetallicAssembly(deltaTime);
      updateCircuitLatches(deltaTime);
      updatePuzzlePlatforms(deltaTime);
      updatePlayer(deltaTime);
      updateLevelOne();
    } else {
      updateWindSystem(deltaTime);
      updateLevelTwoAssembly(deltaTime);
      updatePlayer(deltaTime);
      updateCounterweightSystem(deltaTime);
      updateLevelTwoProgression(deltaTime);
    }
  }

  render(time);
  window.requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  startGardenMusic();
  const key = event.key.toLowerCase();
  if (interfaceState.state === "menu") {
    if (key === "enter") {
      activeLevel = 1;
      resetGame();
    }
    return;
  }
  if (interfaceState.state === "level-selection") {
    if (key === "1") {
      activeLevel = 1;
      resetGame();
    } else if (key === "2") {
      activeLevel = 2;
      resetGame();
    } else if (key === "escape") {
      interfaceState.state = "menu";
    }
    return;
  }
  if (
    interfaceState.state === "level-completed" ||
    interfaceState.state === "game-over" ||
    interfaceState.state === "victory"
  ) {
    if (key === "r") {
      resetGame();
    } else if (key === "enter") {
      interfaceState.state = "menu";
    }
    return;
  }
  if (["arrowleft", "arrowright", "arrowup", "a", "d", "w", " "].includes(key)) {
    event.preventDefault();
  }
  if (key === "arrowleft" || key === "a") {
    input.left = true;
  }
  if (key === "arrowright" || key === "d") {
    input.right = true;
  }
  if (
    (key === "arrowup" || key === "w" || key === " ") &&
    !event.repeat
  ) {
    input.jumpQueued = true;
  }
  if (key === "r") {
    resetGame();
  }
  if (key === "p" && !event.repeat) {
    interfaceState.paused = !interfaceState.paused;
  }
  if (key === "1") {
    activeLevel = 1;
    document.title = "Level 1 - Beginner Garden";
    resetGame();
  }
  if (key === "2") {
    activeLevel = 2;
    document.title = "Level 2 - Stone Counterweights";
    resetGame();
  }
  if (key === "q") {
    if (activeLevel === 2) {
      adjustLevelTwoAngle(-5);
    } else {
      bimetallicAssembly.angleOffset =
        Math.max(-35, bimetallicAssembly.angleOffset - 5);
    }
  }
  if (key === "e") {
    if (activeLevel === 2) {
      adjustLevelTwoAngle(5);
    } else {
      bimetallicAssembly.angleOffset =
        Math.min(35, bimetallicAssembly.angleOffset + 5);
    }
  }
  if (key === "x" && activeLevel === 2 && !event.repeat) {
    cycleLevelTwoStrip();
  }
  if (key === "h") {
    input.heat = true;
    attemptLatchActivation();
  }
  if (key === "c") {
    input.cool = true;
    attemptLatchActivation();
  }
  if (key === "g" && !event.repeat) {
    toggleGateSwitch();
  }
  if (key === "enter" && player.failed) {
    resetGame();
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") {
    input.left = false;
  }
  if (key === "arrowright" || key === "d") {
    input.right = false;
  }
  if (key === "h") {
    input.heat = false;
  }
  if (key === "c") {
    input.cool = false;
  }
});

function getCanvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * GAME_WIDTH,
    y: ((event.clientY - bounds.top) / bounds.height) * GAME_HEIGHT,
  };
}

function isPointerOnThermalMechanism(event) {
  if (activeLevel !== 1) {
    return false;
  }

  const point = getCanvasPoint(event);
  return (
    point.x >= thermalMechanism.x &&
    point.x <= thermalMechanism.x + thermalMechanism.width &&
    point.y >= thermalMechanism.y &&
    point.y <= thermalMechanism.y + thermalMechanism.height
  );
}

function isPointerOnThermalNode(event) {
  if (activeLevel !== 1) {
    return false;
  }
  const point = getCanvasPoint(event);
  const nodes = [
    bimetallicAssembly.nodeA,
    bimetallicAssembly.nodeB,
  ];
  return nodes.some((node) => {
    return (
      Math.hypot(point.x - node.x, point.y - node.y) <= 16
    );
  });
}

function isPointerOnLevelTwoAssembly(event) {
  const point = getCanvasPoint(event);
  const assembly = levelTwoAssembly;
  return (
    point.x >= assembly.x &&
    point.x <= assembly.x + assembly.width &&
    point.y >= assembly.y &&
    point.y <= assembly.y + assembly.height
  );
}

function getLevelTwoStripHit(event) {
  if (activeLevel !== 2) {
    return null;
  }
  const point = getCanvasPoint(event);
  const assembly = levelTwoAssembly;
  for (let index = 0; index < assembly.strips.length; index += 1) {
    const stripY = assembly.y + 58 + index * 44;
    const nodeA = assembly.x + 52;
    const nodeB = assembly.x + assembly.width - 52;
    const nearNode =
      Math.hypot(point.x - nodeA, point.y - stripY) <= 16 ||
      Math.hypot(point.x - nodeB, point.y - stripY) <= 16;
    const onStrip =
      point.x >= nodeA - 10 &&
      point.x <= nodeB + 10 &&
      Math.abs(point.y - stripY) <= 18;
    if (nearNode || onStrip) {
      return index;
    }
  }
  return null;
}

function isPointerOnGateSwitch(event) {
  if (activeLevel !== 1) {
    return false;
  }

  const point = getCanvasPoint(event);
  const gateSwitch = puzzleState.gateSwitch;
  return (
    point.x >= gateSwitch.x &&
    point.x <= gateSwitch.x + gateSwitch.width &&
    point.y >= gateSwitch.y &&
    point.y <= gateSwitch.y + gateSwitch.height
  );
}

function isPointerOnCircuitLatch(event) {
  const point = getCanvasPoint(event);
  const panel =
    activeLevel === 1
      ? { x: 470, y: 516, width: 310, height: 92 }
      : { x: 340, y: 470, width: 390, height: 125 };
  return pointInRect(point, panel);
}

function isPointerOnLevelTwoExit(event) {
  if (activeLevel !== 2) {
    return false;
  }
  const point = getCanvasPoint(event);
  return pointInRect(point, levelTwo.exitSwitch);
}

function toggleGateSwitch() {
  if (activeLevel === 2) {
    if (
      levelTwo.nextLatchIndex >= levelTwoLatches.length &&
      player.x > levelTwo.exitSwitch.x - 90 &&
      player.x < levelTwo.exitSwitch.x + 120
    ) {
      levelTwo.exitSwitchActive = !levelTwo.exitSwitchActive;
      levelTwo.exitGate.open = levelTwo.exitSwitchActive;
      playLatchTone("activated");
    } else {
      playLatchTone("locked");
    }
    return;
  }

  const sunLatch = circuitLatches[2];
  if (!sunLatch.activated) {
    playLatchTone("locked");
    return;
  }

  puzzleState.gateSwitch.active = !puzzleState.gateSwitch.active;
  playLatchTone("activated");
}

canvas.addEventListener("pointermove", (event) => {
  canvas.style.cursor =
    isPointerOnThermalMechanism(event) ||
    isPointerOnGateSwitch(event) ||
    isPointerOnThermalNode(event) ||
    isPointerOnCircuitLatch(event) ||
    isPointerOnLevelTwoExit(event) ||
    (activeLevel === 2 && isPointerOnLevelTwoAssembly(event))
    ? "pointer"
    : "default";
});

canvas.addEventListener("wheel", (event) => {
  const isLevelTwoAssembly =
    activeLevel === 2 && isPointerOnLevelTwoAssembly(event);
  if (
    !isLevelTwoAssembly &&
    !isPointerOnThermalMechanism(event)
  ) {
    return;
  }
  event.preventDefault();
  if (isLevelTwoAssembly) {
    adjustLevelTwoAngle(-Math.sign(event.deltaY) * 3);
  } else {
    bimetallicAssembly.angleOffset = Math.max(
      -35,
      Math.min(
        35,
        bimetallicAssembly.angleOffset -
          Math.sign(event.deltaY) * 3
      )
    );
  }
}, { passive: false });

canvas.addEventListener("pointerdown", (event) => {
  startGardenMusic();
  canvas.setPointerCapture(event.pointerId);
  if (event.pointerType === "mouse") {
    const point = getCanvasPoint(event);
    if (interfaceState.state === "menu") {
      if (pointInRect(point, menuButtons.play)) {
        activeLevel = 1;
        resetGame();
      } else if (pointInRect(point, menuButtons.levels)) {
        interfaceState.state = "level-selection";
      }
      return;
    }
    if (interfaceState.state === "level-selection") {
      if (pointInRect(point, menuButtons.levelOne)) {
        activeLevel = 1;
        resetGame();
      } else if (pointInRect(point, menuButtons.levelTwo)) {
        activeLevel = 2;
        resetGame();
      } else if (pointInRect(point, menuButtons.back)) {
        interfaceState.state = "menu";
      }
      return;
    }
    if (
      interfaceState.state === "level-completed" ||
      interfaceState.state === "game-over" ||
      interfaceState.state === "victory"
    ) {
      if (pointInRect(point, menuButtons.endRestart)) {
        resetGame();
      } else if (pointInRect(point, menuButtons.endMenu)) {
        interfaceState.state = "menu";
      }
      return;
    }
    if (pointInRect(point, interfaceState.pauseButton)) {
      interfaceState.paused = !interfaceState.paused;
    } else if (pointInRect(point, interfaceState.restartButton)) {
      resetGame();
    } else if (isPointerOnCircuitLatch(event)) {
      if (activeLevel === 2) {
        attemptLevelTwoLatchActivation();
      } else {
        attemptLatchActivation();
      }
    } else if (isPointerOnLevelTwoExit(event)) {
      toggleGateSwitch();
    } else if (
      activeLevel === 2 &&
      isPointerOnLevelTwoAssembly(event)
    ) {
      const hitStrip = getLevelTwoStripHit(event);
      if (hitStrip !== null) {
        levelTwoAssembly.selectedStrip = hitStrip;
        playLatchTone("activated");
      } else {
        cycleLevelTwoStrip();
      }
    } else if (isPointerOnGateSwitch(event)) {
      toggleGateSwitch();
    } else if (isPointerOnThermalMechanism(event)) {
      attemptLatchActivation();
      if (!thermalControl.active) {
        thermalControl.active = true;
        thermalControl.mode = "heating";
      } else if (thermalControl.mode === "heating") {
        thermalControl.mode = "cooling";
      } else {
        thermalControl.active = false;
      }
    }
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const relativeY = (event.clientY - bounds.top) / bounds.height;
  if (relativeY < 0.34) {
    input.jumpQueued = true;
  } else {
    const relativeX = (event.clientX - bounds.left) / bounds.width;
    input.left = relativeX < 0.5;
    input.right = relativeX >= 0.5;
  }
});

canvas.addEventListener("pointerup", () => {
  input.left = false;
  input.right = false;
});

canvas.addEventListener("pointercancel", () => {
  input.left = false;
  input.right = false;
});

resizeCanvas();
window.requestAnimationFrame(frame);
