"use strict";

const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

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

function render(time) {
  context.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawAtmosphere(time);
  drawDistantPagoda();
  drawJadePlatform();
  drawGardenWall();
  drawPavilion();
  drawLantern(312, 420, 0.76, 1);
  drawLantern(970, 420, 0.76, 0.9);
  drawBambooCluster(155, 588, false);
  drawBambooCluster(1108, 588, true);
  drawFloweringTree(time);
  drawForegroundPlants(time);
  drawAtmosphericParticles(time);

  context.fillStyle = "rgba(4, 13, 18, 0.18)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function frame(time) {
  render(time);
  window.requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
window.requestAnimationFrame(frame);
