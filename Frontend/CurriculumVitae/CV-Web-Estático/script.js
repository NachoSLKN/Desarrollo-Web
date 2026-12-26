import * as THREE from "https://unpkg.com/three@0.167.1/build/three.module.js";

import { OrbitControls } from "https://unpkg.com/three@0.167.1/examples/jsm/controls/OrbitControls.js?module";
import { GLTFLoader } from "https://unpkg.com/three@0.167.1/examples/jsm/loaders/GLTFLoader.js?module";

/* =========================================================
   CONFIGURACIÓN EDITABLE
========================================================= */

const MODEL_URL = "./models/PITBOYV2.glb";
const PROFILE_IMAGE_URL = "./img/profile.jpg";
const INSTANT_GAMING_QR_URL = "./img/affiliates/instant-gaming-qr.png";
const FLAG_ES_URL = "./img/languages/flag-es.svg";
const FLAG_EN_URL = "./img/languages/flag-en.svg";
const FLAG_DE_URL = "./img/languages/flag-de.svg";
const QUICKMAGIC_LOGO_URL = "./img/affiliates/quickmagic-logo.webp";
const INSTANT_GAMING_LOGO_URL = "./img/affiliates/instant-gaming-logo.png";

const GITHUB_GAMES_DATABASE =
  "https://raw.githubusercontent.com/NachoSLKN/Desarrollo-Videojuegos/main/DATA/projects.json";

const GITHUB_GAMES_REPOSITORY =
  "https://github.com/NachoSLKN/Desarrollo-Videojuegos";

const GITHUB_GAMES_RAW =
  "https://raw.githubusercontent.com/NachoSLKN/Desarrollo-Videojuegos/main";

const GITHUB_WEB_DATABASE =
  "https://raw.githubusercontent.com/NachoSLKN/Desarrollo-Web/main/DATA/web-projects.json";

const GITHUB_WEB_REPOSITORY =
  "https://github.com/NachoSLKN/Desarrollo-Web";

const GITHUB_WEB_RAW =
  "https://raw.githubusercontent.com/NachoSLKN/Desarrollo-Web/main";

const LOCAL_WEB_DATABASE =
  "./data/web-projects.json";


/*
  Estos son los parámetros que debes terminar ajustando.

  screen.position  -> mueve el plano dentro del modelo
  screen.rotation  -> adapta la inclinación del plano al cristal
  screen.width/height -> tamaño del plano

  model.rotation   -> posición frontal exacta del Pip-Boy
  camera.position  -> dónde se coloca la cámara al fijar
  camera.target    -> punto hacia el que mira la cámara
*/
const DEFAULT_CALIBRATION = {
  screen: {
    position: { x: 0.260, y: 0.210, z: -1.160 },
    rotation: { x: -1.570, y: 0.000, z: 0.000 },
    width: 3.130,
    height: 2.280
  },

  model: {
    rotation: { x: 1.630, y: 0.000, z: 0.000 }
  },

  camera: {
    position: { x: 0.180, y: 0.500, z: 6.540 },
    target: { x: 0.220, y: 0.500, z: 0.000 }
  }
};

const FREE_CAMERA = {
  position: new THREE.Vector3(0, 0.8, 8.5),
  target: new THREE.Vector3(0, 0, 0)
};

let calibration = JSON.parse(JSON.stringify(DEFAULT_CALIBRATION));


/* =========================================================
   DOM
========================================================= */

const hero = document.querySelector(".hero-3d");
const canvas = document.querySelector("#scene");
const focusButton = document.querySelector("#focus-toggle");
const resetButton = document.querySelector("#reset-camera");
const loading = document.querySelector("#loading");
const loadingProgress = document.querySelector("#loading-progress");
const loadingText = document.querySelector("#loading-text");

const mobileFocusButton = document.querySelector("#mobile-focus-toggle");
const mobilePrevSectionButton = document.querySelector("#mobile-prev-section");
const mobileNextSectionButton = document.querySelector("#mobile-next-section");
const mobileSectionLabel = document.querySelector("#mobile-section-label");
const navToggle = document.querySelector("#nav-toggle");
const siteNavigation = document.querySelector("#site-navigation");

/*
  Asegura que los controles principales del Pip-Boy sigan visibles
  aunque la cabecera fija quede por encima del topbar original.
*/
if (focusButton) {
  focusButton.textContent = "PIPBOY";
  focusButton.setAttribute("aria-pressed", "false");
  focusButton.title = "Activar o desactivar la vista del Pip-Boy";

  Object.assign(focusButton.style, {
    position: "absolute",
    top: "72px",
    right: "20px",
    zIndex: "30",
    pointerEvents: "auto"
  });
}

/*
  Reiniciar vista deja de mostrarse porque PIPBOY funciona
  como interruptor ON/OFF.
*/
if (resetButton) {
  resetButton.style.display = "none";
}



/* =========================================================
   THREE.JS
========================================================= */

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020503);
scene.fog = new THREE.FogExp2(0x020503, 0.018);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
camera.position.copy(FREE_CAMERA.position);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.enableRotate = true;
controls.enableZoom = true;
controls.autoRotate = false;
controls.minDistance = 4.4;
controls.maxDistance = 13;
controls.target.copy(FREE_CAMERA.target);

scene.add(new THREE.HemisphereLight(0xaaffaa, 0x071008, 1.5));

const keyLight = new THREE.DirectionalLight(0xffffff, 3);
keyLight.position.set(4, 6, 5);
keyLight.castShadow = true;
scene.add(keyLight);

const greenLight = new THREE.PointLight(0x63ff67, 22, 18, 2);
greenLight.position.set(0, 0.2, 2.4);
scene.add(greenLight);

const rimLight = new THREE.PointLight(0x1fb64b, 13, 25, 2);
rimLight.position.set(-4, 2, -3);
scene.add(rimLight);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(12, 64),
  new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.5 })
);

floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.2;
floor.receiveShadow = true;
scene.add(floor);

/* =========================================================
   ESTADO
========================================================= */

let model = null;
let customScreen = null;
let profileImage = null;
let instantGamingQrImage = null;
let quickMagicLogoImage = null;
let instantGamingLogoImage = null;
const languageFlagImages = new Map();
const technologyImages = new Map();

let isFocused = false;
let currentSection = 0;
let lastWheelTime = 0;
let cameraAnimationId = 0;
let modelAnimationId = 0;
let screenEffectAnimationId = 0;
let screenEffectStrength = 0;
let animationMixer = null;
const animationActions = new Map();
let lastWheelAnimationTime = 0;

const sections = [
  {
    tab: "STAT",
    kicker: "USER PROFILE",
    title: "NACHOSLKN",
    subtitle: "VIDEOGAMES · WEB DEV · 3D",
    lines: [
      "Ignacio Liñán Vicente",
      "Desarrollo · tecnología · creación 3D",
      "Madrid, Spain"
    ],
    type: "profile"
  },
  {
    tab: "WEB",
    kicker: "WEB DEVELOPMENT",
    title: "DESARROLLO WEB",
    subtitle: "FRONTEND · BACKEND · DATABASES",
    type: "technologies",
    technologies: [
      ["HTML", "html5"], ["CSS", "css"], ["JavaScript", "javascript"],
      ["TypeScript", "typescript"], ["React", "react"], ["Vite", "vite"],
      ["Next.js", "nextjs"], ["Node.js", "nodejs"], ["Tailwind", "tailwindcss"],
      ["Redux", "redux"], ["Zustand", "zustand"], ["REST API", "restapi"],
      ["Java", "java"], ["Spring", "spring"], ["JPA", "jpa"],
      ["Hibernate", "hibernate"], ["Servlets", "servlets"], ["JSP", "jsp"],
      ["SQL", "sql"], ["MySQL", "mysql"], ["MongoDB", "mongodb"],
      ["Flask", "flask"], ["Docker", "docker"], ["Git / GitHub", "github"]
    ]
  },
  {
    tab: "GAME",
    kicker: "GAME DEVELOPMENT",
    title: "VIDEOJUEGOS",
    subtitle: "GAMEPLAY · SYSTEMS · IMMERSIVE",
    type: "technologies",
    featured: ["VR", "AR"],
    technologies: [
      ["Unity", "unity"], ["Unreal", "unrealengine"], ["Godot", "godot"],
      ["Pygame", "pygame"], ["Adventure Game Studio", "ags"], ["C#", "csharp"],
      ["Python", "python"], ["GDScript", "gdscript"], ["Blueprints", "blueprints"],
      ["Input System", "inputsystem"], ["Netcode", "netcode"], ["WebGL", "webgl"],
      ["Tiled", "tiled"], ["Audacity", "audacity"], ["FMOD", "fmod"], ["VR", "vr"], ["AR", "ar"]
    ]
  },
  {
    tab: "3D",
    kicker: "3D & VISUALS",
    title: "3D / VISUALS",
    subtitle: "MODELING · ASSETS · RENDER",
    type: "technologies",
    technologies: [
      ["Blender", "blender"], ["SimLab", "simlab"],
      ["Krita", "krita"], ["Photoshop", "photoshop"], ["GIMP", "gimp"]
    ],
    noteLines: ["Edición básica · Krita / Photoshop", "Presentación · Modelado · Assets"]
  },
  {
    tab: "CV",
    kicker: "PERSONNEL FILE",
    title: "CURRÍCULUM",
    subtitle: "VIDEOGAMES · WEB DEV · 3D",
    lines: [
      "Español · English · Deutsch",
      "Videojuegos / Videogames · Web Dev · 3D",
      "CV disponible bajo el Pip-Boy"
    ],
    type: "text"
  },
  {
    tab: "AFF",
    kicker: "PARTNERS & AFFILIATES",
    title: "COLABORACIONES",
    subtitle: "QUICKMAGIC · INSTANT GAMING",
    lines: [
      "QuickMagic · Código: NachoSLKN",
      "Instant Gaming · Affiliate: Nacho-slkn",
      "QR y enlaces bajo el Pip-Boy"
    ],
    type: "affiliates"
  }
];

/* =========================================================
   TEXTURA DINÁMICA
========================================================= */

const screenCanvas = document.createElement("canvas");
screenCanvas.width = 1400;
screenCanvas.height = 900;

const ctx = screenCanvas.getContext("2d");

const screenTexture = new THREE.CanvasTexture(screenCanvas);
screenTexture.colorSpace = THREE.SRGBColorSpace;
screenTexture.minFilter = THREE.LinearFilter;
screenTexture.magFilter = THREE.LinearFilter;
screenTexture.generateMipmaps = false;

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);

  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function loadProfileImage() {
  const image = new Image();

  image.onload = () => {
    profileImage = image;
    drawScreen();
  };

  image.onerror = () => {
    profileImage = null;
    drawScreen();
  };

  image.src = PROFILE_IMAGE_URL;
}

function loadInstantGamingQr() {
  const image = new Image();

  image.onload = () => {
    instantGamingQrImage = image;
    drawScreen();
  };

  image.onerror = () => {
    instantGamingQrImage = null;
    drawScreen();
  };

  image.src = INSTANT_GAMING_QR_URL;
}

const TECHNOLOGY_ICON_URLS = {
  html5: "./img/technologies/web/html5.svg",
  css: "./img/technologies/web/css.svg",
  javascript: "./img/technologies/web/javascript.svg",
  typescript: "./img/technologies/web/typescript.svg",
  react: "./img/technologies/web/react.svg",
  vite: "./img/technologies/web/vite.svg",
  nextjs: "./img/technologies/web/nextjs.svg",
  nodejs: "./img/technologies/web/nodejs.svg",
  tailwindcss: "./img/technologies/web/tailwindcss.svg",
  redux: "./img/technologies/web/redux.svg",
  zustand: "./img/technologies/web/zustand.svg",
  restapi: "./img/technologies/web/rest-api.svg",
  java: "./img/technologies/web/java.svg",
  spring: "./img/technologies/web/spring.svg",
  jpa: "./img/technologies/web/jpa.svg",
  hibernate: "./img/technologies/web/hibernate.svg",
  servlets: "./img/technologies/web/servlets.svg",
  jsp: "./img/technologies/web/jsp.svg",
  sql: "./img/technologies/web/sql.svg",
  mysql: "./img/technologies/web/mysql.svg",
  mongodb: "./img/technologies/web/mongodb.svg",
  flask: "./img/technologies/web/flask.svg",
  docker: "./img/technologies/web/docker.svg",
  git: "./img/technologies/web/git.svg",
  github: "./img/technologies/web/github.svg",
  csharp: "./img/technologies/web/csharp.svg",

  unity: "./img/technologies/gamedev/unity.svg",
  unrealengine: "./img/technologies/gamedev/unrealengine.svg",
  godot: "./img/technologies/gamedev/godot.svg",
  python: "./img/technologies/gamedev/python.svg",
  pygame: "./img/technologies/gamedev/pygame.svg",
  ags: "./img/technologies/gamedev/ags.svg",
  gdscript: "./img/technologies/gamedev/gdscript.svg",
  blueprints: "./img/technologies/gamedev/blueprints.svg",
  inputsystem: "./img/technologies/gamedev/input-system.svg",
  netcode: "./img/technologies/gamedev/netcode.svg",
  webgl: "./img/technologies/gamedev/webgl.svg",
  tiled: "./img/technologies/gamedev/Tiled.png",
  audacity: "./img/technologies/gamedev/audacity.svg",
  fmod: "./img/technologies/gamedev/fmod.svg",
  vr: "./img/technologies/gamedev/vr.svg",
  ar: "./img/technologies/gamedev/ar.svg",
  blender: "./img/technologies/3d/blender.svg",
  krita: "./img/technologies/3d/krita.svg",
  photoshop: "./img/technologies/3d/Photoshop.png",
  gimp: "./img/technologies/3d/gimp.svg",
  simlab: "./img/technologies/3d/simlab-vr-logo.png"
};

function loadBrandImages() {
  [[QUICKMAGIC_LOGO_URL, "quick"], [INSTANT_GAMING_LOGO_URL, "instant"]].forEach(([src, key]) => {
    const image = new Image();
    image.onload = () => {
      if (key === "quick") quickMagicLogoImage = image;
      else instantGamingLogoImage = image;
      drawScreen();
    };
    image.onerror = () => drawScreen();
    image.src = src;
  });
}

function getTechnologyImage(icon) {
  if (technologyImages.has(icon)) return technologyImages.get(icon);

  const image = new Image();
  image.onload = drawScreen;
  image.onerror = () => {
    image.failed = true;
    drawScreen();
  };
  image.src = TECHNOLOGY_ICON_URLS[icon] || "";
  technologyImages.set(icon, image);
  return image;
}


function loadLanguageFlags() {
  [
    ["ES", FLAG_ES_URL],
    ["EN", FLAG_EN_URL],
    ["DE", FLAG_DE_URL]
  ].forEach(([key, src]) => {
    const image = new Image();
    image.onload = () => {
      languageFlagImages.set(key, image);
      drawScreen();
    };
    image.onerror = () => drawScreen();
    image.src = src;
  });
}

function drawLanguageBadge(x, y, code, label) {
  const image = languageFlagImages.get(code);

  ctx.fillStyle = "rgba(8,35,10,0.62)";
  roundedRect(ctx, x, y, 330, 105, 16);
  ctx.fill();

  ctx.strokeStyle = "rgba(125,255,105,0.34)";
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, 330, 105, 16);
  ctx.stroke();

  if (image && image.complete && image.naturalWidth) {
    const maxW = 72;
    const maxH = 45;
    const ratio = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight);
    const w = image.naturalWidth * ratio;
    const h = image.naturalHeight * ratio;
    ctx.drawImage(image, x + 24, y + (105 - h) / 2, w, h);
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#baff9e";
  ctx.font = "bold 23px monospace";
  ctx.fillText(code, x + 118, y + 43);

  ctx.fillStyle = "rgba(220,255,210,0.74)";
  ctx.font = "18px monospace";
  ctx.fillText(label, x + 118, y + 74);
}

function drawCvPanel(section) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#76ff69";
  ctx.font = "bold 22px monospace";
  ctx.fillText(section.kicker, 80, 180);

  ctx.fillStyle = "#baff9e";
  ctx.font = "bold 42px monospace";
  ctx.fillText(section.title, 80, 226);

  ctx.fillStyle = "#80ff70";
  ctx.font = "bold 20px monospace";
  ctx.fillText(section.subtitle, 80, 260);

  drawLanguageBadge(90, 320, "ES", "Español");
  drawLanguageBadge(535, 320, "EN", "English");
  drawLanguageBadge(980, 320, "DE", "Deutsch");

  ctx.fillStyle = "rgba(220,255,210,0.84)";
  ctx.font = "24px monospace";
  ctx.fillText("Videojuegos / Videogames · Web Dev · 3D", 90, 520);
  ctx.fillText("CV completo disponible bajo el Pip-Boy", 90, 575);
}

function drawTechnologyGrid(section) {
  const items = section.technologies || [];
  const isGame = section.tab === "GAME";
  const startX = 90;
  const cols = items.length > 12 ? 6 : 4;
  const cellW = items.length > 12 ? 200 : 280;
  const cellH = items.length > 12 ? 102 : 132;
  const iconSize = items.length > 12 ? 46 : 58;

  let startY = 300;

  if (isGame) {
    // Bloque VR/AR separado de la cabecera para evitar solapamientos.
    const featureY = 285;

    ctx.fillStyle = "rgba(125,255,105,0.08)";
    roundedRect(ctx, 75, featureY, 1250, 82, 18);
    ctx.fill();

    ctx.strokeStyle = "rgba(145,255,125,0.46)";
    ctx.lineWidth = 2;
    roundedRect(ctx, 75, featureY, 1250, 82, 18);
    ctx.stroke();

    ctx.fillStyle = "#baff9e";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "left";
    ctx.fillText("IMMERSIVE DEVELOPMENT", 105, featureY + 32);

    ctx.fillStyle = "#76ff69";
    ctx.font = "bold 22px monospace";
    ctx.fillText("VR  ·  AR", 105, featureY + 63);

    startY = 390;
  }

  items.forEach(([name, icon], index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = startX + col * cellW;
    const y = startY + row * cellH;
    const boxW = cellW - 18;
    const boxH = cellH - 10;
    const image = getTechnologyImage(icon);

    ctx.fillStyle = "rgba(8,35,10,0.62)";
    roundedRect(ctx, x, y, boxW, boxH, 14);
    ctx.fill();

    ctx.strokeStyle = "rgba(125,255,105,0.24)";
    ctx.lineWidth = 2;
    roundedRect(ctx, x, y, boxW, boxH, 14);
    ctx.stroke();

    if (image.complete && !image.failed && image.naturalWidth) {
      const ratio = Math.min(iconSize / image.naturalWidth, iconSize / image.naturalHeight);
      const drawW = image.naturalWidth * ratio;
      const drawH = image.naturalHeight * ratio;
      ctx.drawImage(
        image,
        x + 14 + (iconSize - drawW) / 2,
        y + 12 + (iconSize - drawH) / 2,
        drawW,
        drawH
      );
    } else {
      ctx.fillStyle = "#76ff69";
      ctx.font = "bold 22px monospace";
      ctx.textAlign = "center";
      ctx.fillText(name.slice(0, 2).toUpperCase(), x + 14 + iconSize / 2, y + 48);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#baff9e";
    ctx.font = items.length > 12 ? "bold 15px monospace" : "bold 19px monospace";

    const maxChars = items.length > 12 ? 18 : 22;
    const label = name.toUpperCase();
    if (label.length > maxChars) {
      const splitAt = label.lastIndexOf(" ", maxChars);
      const cut = splitAt > 6 ? splitAt : maxChars;
      ctx.fillText(label.slice(0, cut), x + 12, y + boxH - 31);
      ctx.fillText(label.slice(cut).trim(), x + 12, y + boxH - 11);
    } else {
      ctx.fillText(label, x + 12, y + boxH - 18);
    }
  });

  if (section.noteLines) {
    ctx.fillStyle = "rgba(220,255,210,0.78)";
    ctx.font = "21px monospace";
    ctx.textAlign = "left";
    section.noteLines.forEach((line, i) => ctx.fillText(line, 90, 735 + i * 35));
  }
}

function drawAffiliatePanel() {
  const cards = [
    { x: 75, title: "QUICKMAGIC", image: quickMagicLogoImage, detail: "20% commission · Code NachoSLKN" },
    { x: 455, title: "INSTANT GAMING", image: instantGamingLogoImage, detail: "3% commission · Nacho-slkn" }
  ];
  cards.forEach(card => {
    ctx.fillStyle="#061607"; roundedRect(ctx,card.x,250,340,300,22); ctx.fill();
    ctx.strokeStyle="rgba(145,255,125,.7)"; ctx.lineWidth=3; roundedRect(ctx,card.x,250,340,300,22); ctx.stroke();
    if(card.image) {
      const maxW=260,maxH=105,r=Math.min(maxW/card.image.width,maxH/card.image.height);
      ctx.drawImage(card.image,card.x+(340-card.image.width*r)/2,285,card.image.width*r,card.image.height*r);
    }
    ctx.fillStyle="#baff9e";ctx.font="bold 25px monospace";ctx.textAlign="center";ctx.fillText(card.title,card.x+170,430);
    ctx.fillStyle="rgba(220,255,210,.75)";ctx.font="16px monospace";ctx.fillText(card.detail,card.x+170,475);
  });
  const qx=875,qy=245,qs=280;
  ctx.fillStyle="#fff";ctx.fillRect(qx-8,qy-8,qs+16,qs+16);
  if(instantGamingQrImage) ctx.drawImage(instantGamingQrImage,qx,qy,qs,qs);
  ctx.fillStyle="#baff9e";ctx.font="bold 21px monospace";ctx.textAlign="center";ctx.fillText("INSTANT GAMING QR",qx+qs/2,qy+qs+48);
}

function drawPortrait() {
  const x = 75;
  const y = 245;
  const width = 320;
  const height = 420;

  ctx.save();
  roundedRect(ctx, x, y, width, height, 24);
  ctx.clip();

  ctx.fillStyle = "#061607";
  ctx.fillRect(x, y, width, height);

  if (profileImage) {
    const imageRatio = profileImage.width / profileImage.height;
    const targetRatio = width / height;

    let sourceWidth = profileImage.width;
    let sourceHeight = profileImage.height;
    let sourceX = 0;
    let sourceY = 0;

    if (imageRatio > targetRatio) {
      sourceWidth = profileImage.height * targetRatio;
      sourceX = (profileImage.width - sourceWidth) / 2;
    } else {
      sourceHeight = profileImage.width / targetRatio;
      sourceY = (profileImage.height - sourceHeight) / 2;
    }

    ctx.globalAlpha = 1;

    ctx.drawImage(
      profileImage,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      x,
      y,
      width,
      height
    );

    /*
      Tratamiento visual de la foto para integrarla en el Pip-Boy:
      capa verde, contraste y líneas de escaneo.
    */
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "rgba(105, 255, 115, 0.72)";
    ctx.fillRect(x, y, width, height);

    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgba(65, 255, 85, 0.24)";
    ctx.fillRect(x, y, width, height);

    ctx.globalCompositeOperation = "source-over";

    ctx.fillStyle = "rgba(140, 255, 125, 0.10)";
    for (let lineY = y; lineY < y + height; lineY += 7) {
      ctx.fillRect(x, lineY, width, 2);
    }
  } else {
    ctx.fillStyle = "#9cff86";
    ctx.font = "bold 150px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NS", x + width / 2, y + height / 2);
  }

  ctx.restore();

  ctx.strokeStyle = "rgba(145, 255, 125, 0.75)";
  ctx.lineWidth = 4;
  roundedRect(ctx, x, y, width, height, 24);
  ctx.stroke();
}

function drawScreen() {
  const width = screenCanvas.width;
  const height = screenCanvas.height;
  const section = sections[currentSection];

  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createRadialGradient(
    width * 0.52,
    height * 0.43,
    40,
    width * 0.52,
    height * 0.43,
    width * 0.74
  );

  gradient.addColorStop(0, "#0b2b0d");
  gradient.addColorStop(0.55, "#061607");
  gradient.addColorStop(1, "#020703");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(150, 255, 125, 0.8)";
  ctx.lineWidth = 5;
  roundedRect(ctx, 20, 20, width - 40, height - 40, 38);
  ctx.stroke();

  const tabY = 84;
  const tabStartX = 70;
  const tabWidth = (width - tabStartX * 2) / sections.length;

  ctx.font = "bold 34px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  sections.forEach((item, index) => {
    const x = tabStartX + index * tabWidth;

    ctx.fillStyle =
      index === currentSection
        ? "#baff9e"
        : "rgba(190,255,175,0.48)";

    ctx.fillText(item.tab, x + tabWidth / 2, tabY);

    if (index === currentSection) {
      ctx.fillRect(x + 30, 119, tabWidth - 60, 7);
    }
  });

  ctx.strokeStyle = "rgba(130,255,110,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(70, 144);
  ctx.lineTo(width - 70, 144);
  ctx.stroke();

  if (section.type === "technologies") {
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#76ff69";
    ctx.font = "bold 20px monospace";
    ctx.fillText(section.kicker, 80, 178);

    ctx.fillStyle = "#baff9e";
    ctx.font = "bold 38px monospace";
    ctx.fillText(section.title, 80, 220);

    ctx.fillStyle = "#80ff70";
    ctx.font = "bold 18px monospace";
    ctx.fillText(section.subtitle, 80, 252);

    drawTechnologyGrid(section);
  } else if (section.type === "affiliates") {
    ctx.textAlign="left"; ctx.fillStyle="#76ff69"; ctx.font="bold 24px monospace"; ctx.fillText(section.kicker,75,190);
    ctx.fillStyle="#baff9e";ctx.font="bold 44px monospace";ctx.fillText(section.title,75,235);
    drawAffiliatePanel();
  } else if (section.tab === "CV") {
    drawCvPanel(section);
  } else {
    if (section.type === "profile") drawPortrait();
    const contentX = section.type === "profile" ? 450 : 120;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#76ff69"; ctx.font = "bold 26px monospace"; ctx.fillText(section.kicker, contentX, 235);
    ctx.fillStyle = "#baff9e"; ctx.font = "bold 62px monospace"; ctx.fillText(section.title, contentX, 322);
    ctx.fillStyle = "#80ff70"; ctx.font = "bold 27px monospace"; ctx.fillText(section.subtitle, contentX, 378);
    ctx.fillStyle = "rgba(220,255,210,0.84)"; ctx.font = "28px monospace";
    (section.lines || []).forEach((line, index) => ctx.fillText(line, contentX, 475 + index * 57));
  }

  ctx.strokeStyle = "rgba(130,255,110,0.35)";
  ctx.beginPath();
  ctx.moveTo(70, height - 116);
  ctx.lineTo(width - 70, height - 116);
  ctx.stroke();

  ctx.fillStyle = "#78ff6d";
  ctx.font = "bold 24px monospace";
  ctx.fillText(
    `${String(currentSection + 1).padStart(2, "0")} / ${String(sections.length).padStart(2, "0")}`,
    80,
    height - 66
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(210,255,200,0.65)";
  ctx.fillText("SCROLL / SWIPE TO NAVIGATE", width - 80, height - 66);

  ctx.globalAlpha = 0.09;
  ctx.fillStyle = "#8cff78";

  for (let y = 0; y < height; y += 8) {
    ctx.fillRect(0, y, width, 2);
  }

  ctx.globalAlpha = 1;
  screenTexture.needsUpdate = true;
}

/* =========================================================
   PANTALLA Y CALIBRACIÓN
========================================================= */

function applyCalibration({ updateGeometry = true } = {}) {
  if (!model || !customScreen) return;

  const screen = calibration.screen;

  customScreen.position.set(
    screen.position.x,
    screen.position.y,
    screen.position.z
  );

  customScreen.rotation.set(
    screen.rotation.x,
    screen.rotation.y,
    screen.rotation.z
  );

  if (updateGeometry) {
    customScreen.geometry.dispose();
    customScreen.geometry = new THREE.PlaneGeometry(
      screen.width,
      screen.height
    );
  }

  if (isFocused) {
    model.rotation.set(
      calibration.model.rotation.x,
      calibration.model.rotation.y,
      calibration.model.rotation.z
    );

    camera.position.set(
      calibration.camera.position.x,
      calibration.camera.position.y,
      calibration.camera.position.z
    );

    controls.target.set(
      calibration.camera.target.x,
      calibration.camera.target.y,
      calibration.camera.target.z
    );

    controls.update();
  }
}

function createCustomScreen() {
  const geometry = new THREE.PlaneGeometry(
    calibration.screen.width,
    calibration.screen.height
  );

  const material = new THREE.MeshBasicMaterial({
    map: screenTexture,
    toneMapped: false,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthTest: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4
  });

  customScreen = new THREE.Mesh(geometry, material);
  customScreen.renderOrder = 20;
  customScreen.visible = false;
  customScreen.scale.set(1, 0.02, 1);

  model.add(customScreen);
  applyCalibration();
  drawScreen();
}



/* =========================================================
   CARGA DEL MODELO
========================================================= */

const loader = new GLTFLoader();

loader.load(
  MODEL_URL,

  (gltf) => {
    model = gltf.scene;
    animationMixer = new THREE.AnimationMixer(model);
    animationActions.clear();

    /*
      IMPORTANTE:
      Blender exportó algunos nombres de Action cruzados.
      Por eso NO confiamos únicamente en el nombre del clip.
      Identificamos cada animación por el objeto real que mueve.
    */

    function getAnimatedTargets(clip) {
      return [
        ...new Set(
          (clip.tracks ?? []).map((track) => {
            const dotIndex = track.name.indexOf(".");
            return dotIndex >= 0
              ? track.name.slice(0, dotIndex)
              : track.name;
          })
        )
      ];
    }

    function scoreClip(clip) {
      return (clip.tracks?.length ?? 0) * 1000 + (clip.duration ?? 0);
    }

    function findBestClipByTarget(patterns) {
      const matching = gltf.animations.filter((clip) => {
        const targets = getAnimatedTargets(clip).join(" ").toLowerCase();

        return patterns.some((pattern) => pattern.test(targets));
      });

      return matching.sort((a, b) => scoreClip(b) - scoreClip(a))[0] ?? null;
    }

    function findBestClipByName(name) {
      return gltf.animations
        .filter((clip) => clip.name === name)
        .sort((a, b) => scoreClip(b) - scoreClip(a))[0] ?? null;
    }

    /*
      Nombres de objetos vistos en Blender:
      - knob1...      -> knob superior izquierdo
      - RightKnob...  -> rueda lateral derecha
      - light1...     -> botón rojo
    */
    const logicalClips = {
      Button_Press:
        findBestClipByTarget([
          /^light1/i,
          /button/i,
          /bottom.*button/i
        ]) ??
        findBestClipByName("Button_Press"),

      Knob_Rotate:
        findBestClipByTarget([
          /^knob1/i,
          /bigknob/i,
          /left.*knob/i
        ]) ??
        findBestClipByName("Knob_Rotate"),

      Wheel_Rotate:
        findBestClipByTarget([
          /^rightknob/i,
          /wheel/i,
          /side.*knob/i
        ]) ??
        findBestClipByName("Wheel_Rotate")
    };

    Object.entries(logicalClips).forEach(([logicalName, clip]) => {
      if (!clip) {
        console.warn(`No se encontró el clip físico para ${logicalName}`);
        return;
      }

      const action = animationMixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = false;
      action.enabled = true;

      animationActions.set(logicalName, action);

      console.log(
        `[Pip-Boy] ${logicalName} -> clip "${clip.name}"`,
        {
          objetos: getAnimatedTargets(clip),
          duracion: clip.duration,
          pistas: clip.tracks.map((track) => track.name)
        }
      );
    });

    model.traverse((child) => {
      if (!child.isMesh) return;

      child.castShadow = true;
      child.receiveShadow = true;

      if (child.material) {
        child.material.metalness = Math.min(
          child.material.metalness ?? 0.55,
          0.75
        );

        child.material.roughness = Math.max(
          child.material.roughness ?? 0.35,
          0.26
        );
      }
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    model.position.sub(center);

    const maxAxis = Math.max(size.x, size.y, size.z);
    const desiredSize = 5.2;
    const scale = desiredSize / maxAxis;

    model.scale.setScalar(scale);

    model.rotation.set(
      calibration.model.rotation.x,
      calibration.model.rotation.y,
      calibration.model.rotation.z
    );

    scene.add(model);

    createCustomScreen();
    loadProfileImage();
    loadInstantGamingQr();
loadBrandImages();
loadLanguageFlags();

    loadingProgress.style.width = "100%";
    loadingText.textContent = "";

    window.setTimeout(() => {
      loading.classList.add("done");
    }, 450);
  },

  (event) => {
    if (!event.total) return;

    const percent = Math.round((event.loaded / event.total) * 100);

    loadingProgress.style.width = `${percent}%`;
    loadingText.textContent = "";
  },

  (error) => {
    console.error("No se pudo cargar el modelo:", error);
    loadingText.textContent =
      "No se pudo cargar NachoSLKN.com.";
  }
);

/* =========================================================
   ANIMACIONES Y FOCO
========================================================= */

function playModelAnimation(name, direction = 1) {
  const action = animationActions.get(name);

  if (!action) {
    console.warn(`Animación no disponible: ${name}`);
    return false;
  }

  action.stop();
  action.enabled = true;
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = false;

  if (direction < 0) {
    action.timeScale = -1;
    action.time = action.getClip().duration;
  } else {
    action.timeScale = 1;
    action.time = 0;
  }

  action.play();
  return true;
}

function focusPositionVector() {
  return new THREE.Vector3(
    calibration.camera.position.x,
    calibration.camera.position.y,
    calibration.camera.position.z
  );
}

function focusTargetVector() {
  return new THREE.Vector3(
    calibration.camera.target.x,
    calibration.camera.target.y,
    calibration.camera.target.z
  );
}

function focusRotationEuler() {
  return new THREE.Euler(
    calibration.model.rotation.x,
    calibration.model.rotation.y,
    calibration.model.rotation.z
  );
}

function animateCamera(destinationPosition, destinationTarget, duration = 760) {
  const animationId = ++cameraAnimationId;
  const startPosition = camera.position.clone();
  const startTarget = controls.target.clone();
  const startTime = performance.now();

  function update(now) {
    if (animationId !== cameraAnimationId) return;

    const raw = Math.min((now - startTime) / duration, 1);
    const t = 1 - Math.pow(1 - raw, 3);

    camera.position.lerpVectors(startPosition, destinationPosition, t);
    controls.target.lerpVectors(startTarget, destinationTarget, t);
    controls.update();

    if (raw < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

function animateModelRotation(destination, duration = 720) {
  if (!model) return;

  const animationId = ++modelAnimationId;

  const start = new THREE.Euler(
    model.rotation.x,
    model.rotation.y,
    model.rotation.z
  );

  const startTime = performance.now();

  function update(now) {
    if (animationId !== modelAnimationId) return;

    const raw = Math.min((now - startTime) / duration, 1);
    const t = 1 - Math.pow(1 - raw, 3);

    model.rotation.x = THREE.MathUtils.lerp(start.x, destination.x, t);
    model.rotation.y = THREE.MathUtils.lerp(start.y, destination.y, t);
    model.rotation.z = THREE.MathUtils.lerp(start.z, destination.z, t);

    if (raw < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}


function animateScreenHologram(show, duration = 520) {
  if (!customScreen) return;

  const animationId = ++screenEffectAnimationId;
  const material = customScreen.material;

  const startOpacity = material.opacity;
  const startScaleY = customScreen.scale.y;
  const targetOpacity = show ? 1 : 0;
  const targetScaleY = show ? 1 : 0.02;
  const startTime = performance.now();

  if (show) {
    customScreen.visible = true;
  }

  function update(now) {
    if (animationId !== screenEffectAnimationId) return;

    const raw = Math.min((now - startTime) / duration, 1);
    const eased = show
      ? 1 - Math.pow(1 - raw, 3)
      : raw * raw;

    material.opacity = THREE.MathUtils.lerp(
      startOpacity,
      targetOpacity,
      eased
    );

    customScreen.scale.y = THREE.MathUtils.lerp(
      startScaleY,
      targetScaleY,
      eased
    );

    /*
      Pequeño parpadeo inicial/final para dar sensación
      de proyección holográfica y no de aparición plana.
    */
    const flicker =
      Math.sin(raw * Math.PI * 18) *
      (1 - raw) *
      0.16;

    material.opacity = THREE.MathUtils.clamp(
      material.opacity + flicker,
      0,
      1
    );

    screenEffectStrength = show ? 1 - raw : raw;

    if (raw < 1) {
      requestAnimationFrame(update);
      return;
    }

    material.opacity = targetOpacity;
    customScreen.scale.y = targetScaleY;
    screenEffectStrength = 0;

    if (!show) {
      customScreen.visible = false;
    }
  }

  requestAnimationFrame(update);
}

function showHolographicScreen() {
  if (!customScreen) return;

  applyCalibration();
  animateScreenHologram(true, 560);
}

function hideHolographicScreen() {
  if (!customScreen || !customScreen.visible) return;

  animateScreenHologram(false, 360);
}

function setFocus(nextState) {
  isFocused = nextState;
  if (animationMixer) playModelAnimation("Button_Press");

  controls.enableRotate = !isFocused;
  controls.enableZoom = !isFocused;

  if (isFocused) {
    if (focusButton) {
      focusButton.textContent = "PIPBOY";
      focusButton.setAttribute("aria-pressed", "true");
      focusButton.title = "Pip-Boy activado · pulsar para liberar";
    }

    if (mobileFocusButton) {
      mobileFocusButton.textContent = "CERRAR PANTALLA";
    }

    hideHolographicScreen();

    animateModelRotation(focusRotationEuler());
    animateCamera(focusPositionVector(), focusTargetVector());

    /*
      La pantalla aparece cuando el Pip-Boy ya está llegando
      a la posición calibrada.
    */
    window.setTimeout(() => {
      if (isFocused) {
        showHolographicScreen();
      }
    }, 470);
  } else {
    if (focusButton) {
      focusButton.textContent = "PIPBOY";
      focusButton.setAttribute("aria-pressed", "false");
      focusButton.title = "Pip-Boy desactivado · pulsar para fijar";
    }

    if (mobileFocusButton) {
      mobileFocusButton.textContent = currentUiLanguage === "es" ? "ABRIR PANTALLA" : currentUiLanguage === "de" ? "BILDSCHIRM ÖFFNEN" : "OPEN SCREEN";
    }

    hideHolographicScreen();

    /*
      Esperamos ligeramente a que el holograma se apague
      antes de devolver la cámara al modo libre.
    */
    window.setTimeout(() => {
      if (!isFocused) {
        animateCamera(FREE_CAMERA.position, FREE_CAMERA.target);
      }
    }, 190);
  }
}

focusButton?.addEventListener("click", () => {
  setFocus(!isFocused);
});

canvas.addEventListener("click", () => {
  /*
    Primer clic sobre el Pip-Boy:
      fija la cámara y abre la interfaz.

    Clics posteriores, con la pantalla ya fijada:
      reproducen físicamente el botón rojo.
  */
  if (!isFocused) {
    setFocus(true);
    return;
  }

  playModelAnimation("Button_Press");
});

mobileFocusButton?.addEventListener("click", () => {
  setFocus(!isFocused);
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;

  if (event.key.toLowerCase() === "f") {
    setFocus(!isFocused);
  }

  if (isFocused && event.key === "ArrowLeft") {
    selectSection(currentSection - 1);
  }

  if (isFocused && event.key === "ArrowRight") {
    selectSection(currentSection + 1);
  }
});

mobilePrevSectionButton?.addEventListener("click", () => {
  if (!isFocused) setFocus(true);
  selectSection(currentSection - 1);
});

mobileNextSectionButton?.addEventListener("click", () => {
  if (!isFocused) setFocus(true);
  selectSection(currentSection + 1);
});



/* =========================================================
   SECCIONES DE LA PANTALLA
========================================================= */

function selectSection(index) {
  const nextSection = (index + sections.length) % sections.length;

  if (nextSection !== currentSection) {
    const forward =
      index > currentSection ||
      (currentSection === sections.length - 1 && nextSection === 0);

    playModelAnimation("Knob_Rotate", forward ? 1 : -1);
  }

  currentSection = nextSection;
  drawScreen();

  if (mobileSectionLabel) {
    mobileSectionLabel.textContent = sections[currentSection].tab;
  }
}

window.addEventListener(
  "wheel",

  (event) => {
    const now = performance.now();

    if (!isFocused) {
      if (now - lastWheelAnimationTime >= 320) {
        lastWheelAnimationTime = now;
        playModelAnimation(
          "Wheel_Rotate",
          event.deltaY >= 0 ? 1 : -1
        );
      }

      return;
    }

    event.preventDefault();

    if (now - lastWheelTime < 430) return;

    lastWheelTime = now;

    selectSection(
      currentSection + (event.deltaY > 0 ? 1 : -1)
    );
  },

  { passive: false }
);


let mobileTouchStartX = null;
let mobileTouchStartY = null;

canvas.addEventListener("touchstart", (event) => {
  if (!event.touches.length) return;
  mobileTouchStartX = event.touches[0].clientX;
  mobileTouchStartY = event.touches[0].clientY;
}, { passive: true });

canvas.addEventListener("touchend", (event) => {
  if (!isFocused || mobileTouchStartX === null || mobileTouchStartY === null) {
    mobileTouchStartX = null;
    mobileTouchStartY = null;
    return;
  }

  const deltaX = event.changedTouches[0].clientX - mobileTouchStartX;
  const deltaY = event.changedTouches[0].clientY - mobileTouchStartY;

  mobileTouchStartX = null;
  mobileTouchStartY = null;

  if (Math.abs(deltaX) < 45 || Math.abs(deltaX) < Math.abs(deltaY)) return;

  selectSection(currentSection + (deltaX < 0 ? 1 : -1));
}, { passive: true });


/* =========================================================
   CABECERA RESPONSIVE
========================================================= */

navToggle?.addEventListener("click", () => {
  const open = siteNavigation?.classList.toggle("open") ?? false;
  navToggle?.setAttribute("aria-expanded", String(open));
});

siteNavigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    siteNavigation.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  });
});

/* =========================================================
   CATÁLOGO DE VIDEOJUEGOS DESDE GITHUB
========================================================= */

function escapeProjectText(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function encodeGitHubPath(path) {
  return String(path ?? "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function createGameUrls(game) {
  const hasFolder = Boolean(game.folder);
  const encodedFolder = hasFolder
    ? encodeGitHubPath(game.folder)
    : "";

  const imageFile = game.image || "Portada.png";

  return {
    github:
      game.github ||
      (hasFolder
        ? `${GITHUB_GAMES_REPOSITORY}/tree/main/${encodedFolder}`
        : ""),

    image:
      game.imageUrl ||
      (hasFolder
        ? `${GITHUB_GAMES_RAW}/${encodedFolder}/${encodeURIComponent(imageFile)}`
        : ""),

    readme:
      game.readme ||
      (hasFolder
        ? `${GITHUB_GAMES_REPOSITORY}/blob/main/${encodedFolder}/README.md`
        : "")
  };
}

let githubGames = [];
let githubGamesPageIndex = 0;

function githubGamesItemsPerPage() {
  return window.matchMedia("(max-width: 820px)").matches ? 1 : 2;
}

function renderGithubGamesPage() {
  const grid = document.querySelector("#github-games-grid");
  const pageLabel = document.querySelector("#github-games-page");
  const previousButton = document.querySelector("#github-games-prev");
  const nextButton = document.querySelector("#github-games-next");

  if (!grid || !pageLabel || !previousButton || !nextButton) return;

  const itemsPerPage = githubGamesItemsPerPage();
  const pageCount = Math.max(
    1,
    Math.ceil(githubGames.length / itemsPerPage)
  );

  githubGamesPageIndex = Math.min(
    githubGamesPageIndex,
    pageCount - 1
  );

  const start = githubGamesPageIndex * itemsPerPage;
  const visibleGames = githubGames.slice(
    start,
    start + itemsPerPage
  );

  grid.replaceChildren();

  visibleGames.forEach((game, visibleIndex) => {
    grid.appendChild(
      createGameCard(game, start + visibleIndex)
    );
  });

  pageLabel.textContent = githubGames.length
    ? `${githubGamesPageIndex + 1} / ${pageCount}`
    : "0 / 0";

  previousButton.disabled = githubGamesPageIndex <= 0;
  nextButton.disabled = githubGamesPageIndex >= pageCount - 1;
}

function ensureInlineGameStyles() {
  if (document.querySelector("#inline-game-styles")) return;

  const style = document.createElement("style");
  style.id = "inline-game-styles";
  style.textContent = `
    .github-game-cover.inline-game-active {
      position: relative;
      aspect-ratio: 16 / 9;
      min-height: 360px;
      background: #000;
      overflow: hidden;
    }

    .inline-game-frame {
      width: 100%;
      height: 100%;
      min-height: 360px;
      border: 0;
      display: block;
      background: #000;
    }

    .inline-game-toolbar {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 5;
      display: flex;
      gap: 8px;
    }

    /*
      Pantalla completa visual:
      ocupa toda la ventana sin utilizar requestFullscreen(),
      evitando que Pygbag reinicie el juego.
    */
    .github-game-cover.inline-game-active.inline-game-expanded {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      min-height: 100vh;
      aspect-ratio: auto;
      z-index: 100000;
      background: #000;
    }

    .github-game-cover.inline-game-active.inline-game-expanded .inline-game-frame {
      width: 100%;
      height: 100%;
      min-height: 100vh;
    }

    .github-game-cover.inline-game-active.inline-game-expanded .inline-game-toolbar {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 100001;
    }

    .inline-game-toolbar button {
      border: 1px solid #63ff67;
      background: rgba(0, 12, 3, 0.92);
      color: #baff9e;
      font: inherit;
      padding: 8px 12px;
      cursor: pointer;
    }

    .inline-game-toolbar button:hover,
    .inline-game-toolbar button:focus-visible {
      background: #63ff67;
      color: #001804;
    }

    .terminal-link.inline-play-button {
      font: inherit;
      cursor: pointer;
    }

    @media (max-width: 820px) {
      .github-game-cover.inline-game-active,
      .inline-game-frame {
        min-height: 240px;
      }
    }
  `;

  document.head.appendChild(style);
}

function createGameCard(game, index) {
  ensureInlineGameStyles();

  const urls = createGameUrls(game);
  const tags = Array.isArray(game.tags) ? game.tags : [];

  const article = document.createElement("article");
  article.className = "github-game-card";

  function createActionButton({
    url,
    label,
    className = "",
    download = false
  }) {
    if (!url) return "";

    const extraClass = className ? ` ${className}` : "";
    const downloadAttribute = download ? " download" : "";

    return `
      <a
        class="terminal-link${extraClass}"
        href="${escapeProjectText(url)}"
        target="_blank"
        rel="noopener noreferrer"${downloadAttribute}
      >
        ${escapeProjectText(label)}
      </a>
    `;
  }

  /*
    JUGAR ONLINE ya no abre otra pestaña.
    Al pulsarlo, la portada de la tarjeta se sustituye por un iframe.
    Se usa embedUrl cuando exista y, como respaldo, playUrl.
  */
  const inlineGameUrl = game.embedUrl || game.playUrl || "";

  const playButton = inlineGameUrl
    ? `
      <button
        type="button"
        class="terminal-link play-link inline-play-button"
        data-inline-play
      >
        ${escapeProjectText(game.playLabel || uiText("action.play", "PLAY ONLINE"))}
      </button>
    `
    : "";

  const downloadButton = createActionButton({
    url: game.downloadUrl,
    label: game.downloadLabel || uiText("action.downloadwin", "DOWNLOAD WINDOWS"),
    className: "download-link"
  });

  const itchButton = createActionButton({
    url: game.itchUrl,
    label: game.itchLabel || uiText("action.viewitch", "VIEW ON ITCH.IO"),
    className: "itch-link"
  });

  const projectButton = createActionButton({
    url: game.github || game.folder ? urls.github : "",
    label: uiText("action.project", "VIEW PROJECT")
  });

  const githubPcButton = createActionButton({
    url: game.githubPc,
    label: uiText("action.codepc", "PC CODE"),
    className: "secondary-link"
  });

  const githubWebButton = createActionButton({
    url: game.githubWeb,
    label: uiText("action.codeweb", "WEB CODE"),
    className: "secondary-link"
  });

  const readmeButton = createActionButton({
    url: game.readme || game.folder ? urls.readme : "",
    label: uiText("action.readme", "VIEW README"),
    className: "secondary-link"
  });

  const gameplayUrl =
    game.gameplay ||
    game.development ||
    game.video ||
    "";

  const gameplayLabel =
    game.gameplayLabel
      ? (currentUiLanguage === "es"
          ? game.gameplayLabel
          : /GAMEPLAY/i.test(game.gameplayLabel)
            ? uiText("action.gameplay", "WATCH GAMEPLAY")
            : uiText("action.development", "VIEW DEVELOPMENT"))
      : (String(game.status || "").toLowerCase().includes("demo")
          ? uiText("action.gameplay", "WATCH GAMEPLAY")
          : uiText("action.development", "VIEW DEVELOPMENT"));

  const gameplayButton = createActionButton({
    url: gameplayUrl,
    label: gameplayLabel,
    className: "gameplay-link"
  });

  article.innerHTML = `
    <div class="github-game-cover">
      <img
        ${urls.image ? `src="${escapeProjectText(urls.image)}"` : ""}
        alt="Portada de ${escapeProjectText(game.title)}"
        loading="lazy"
      >

      <div class="github-game-cover-fallback" aria-hidden="true" hidden>
        ${escapeProjectText(game.engine || "GAME")}
      </div>
    </div>

    <div class="github-game-content">
      <p class="project-code">
        PROJECT_${String(index + 1).padStart(3, "0")}
        · ${escapeProjectText(localizedProjectValue("games", game, "status", "PROJECT"))}
      </p>

      <h3>${escapeProjectText(localizedProjectValue("games", game, "title", uiText("project.untitled", "Untitled project")))}</h3>

      <p class="github-game-engine">
        ${escapeProjectText(game.engine || uiText("engine.missing", "Engine not specified"))}
      </p>

      <p class="github-game-description">
        ${escapeProjectText(localizedProjectValue("games", game, "description", currentUiLanguage === "es" ? "Sin descripción disponible." : currentUiLanguage === "de" ? "Keine Beschreibung verfügbar." : "No description available."))}
      </p>

      <div class="tech-list">
        ${tags
      .map((tag) => `<span>${escapeProjectText(tag)}</span>`)
      .join("")}
      </div>

      <div class="project-actions">
        ${projectButton}
        ${githubPcButton}
        ${githubWebButton}
        ${readmeButton}
      </div>
    </div>
  `;

  const cover = article.querySelector(".github-game-cover");
  const image = article.querySelector("img");
  const fallback = article.querySelector(".github-game-cover-fallback");
  const playControl = article.querySelector("[data-inline-play]");

  const showImage = () => {
    if (cover.classList.contains("inline-game-active")) return;
    image.hidden = false;
    fallback.hidden = true;
  };

  const showFallback = () => {
    if (cover.classList.contains("inline-game-active")) return;
    image.hidden = true;
    fallback.hidden = false;
  };

  image.addEventListener("load", showImage);
  image.addEventListener("error", showFallback);

  if (image.complete) {
    image.naturalWidth > 0 ? showImage() : showFallback();
  }

  if (playControl && inlineGameUrl) {
    let gameOpen = false;
    let expandedPlaceholder = null;
    let originalParent = null;
    let originalNextSibling = null;

    const restoreCoverToCard = () => {
      cover.classList.remove("inline-game-expanded");

      if (expandedPlaceholder?.parentNode) {
        expandedPlaceholder.parentNode.insertBefore(
          cover,
          expandedPlaceholder
        );

        expandedPlaceholder.remove();
      } else if (originalParent) {
        originalParent.insertBefore(cover, originalNextSibling);
      }

      expandedPlaceholder = null;
      originalParent = null;
      originalNextSibling = null;
      document.body.style.overflow = "";
    };

    const closeInlineGame = () => {
      restoreCoverToCard();

      cover.querySelector(".inline-game-frame")?.remove();
      cover.querySelector(".inline-game-toolbar")?.remove();
      cover.classList.remove("inline-game-active");

      gameOpen = false;
      playControl.textContent = game.playLabel || uiText("action.play", "PLAY ONLINE");

      image.naturalWidth > 0 ? showImage() : showFallback();
    };

    playControl.addEventListener("click", () => {
      if (gameOpen) {
        closeInlineGame();
        return;
      }

      gameOpen = true;
      image.hidden = true;
      fallback.hidden = true;
      cover.classList.add("inline-game-active");
      playControl.textContent = uiText("action.closegame", "CLOSE GAME");

      const frame = document.createElement("iframe");
      frame.className = "inline-game-frame";
      frame.src = inlineGameUrl;
      frame.title = `Jugar a ${game.title || "videojuego"}`;
      frame.loading = "eager";
      frame.allow = "autoplay; fullscreen; gamepad; clipboard-read; clipboard-write";
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

      frame.style.width = "100%";
      frame.style.height = "100%";
      frame.style.border = "0";

      const toolbar = document.createElement("div");
      toolbar.className = "inline-game-toolbar";

      const fullscreenButton = document.createElement("button");
      fullscreenButton.type = "button";
      fullscreenButton.textContent = uiText("action.fullscreen", "FULL SCREEN");

      fullscreenButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        const expanded = cover.classList.contains("inline-game-expanded");

        if (!expanded) {
          originalParent = cover.parentNode;
          originalNextSibling = cover.nextSibling;

          expandedPlaceholder = document.createComment(
            "posición original del juego"
          );

          originalParent.insertBefore(expandedPlaceholder, cover);
          document.body.appendChild(cover);

          cover.classList.add("inline-game-expanded");
          document.body.style.overflow = "hidden";

          fullscreenButton.textContent = uiText("action.exitfullscreen", "EXIT FULL SCREEN");
        } else {
          restoreCoverToCard();
          fullscreenButton.textContent = uiText("action.fullscreen", "FULL SCREEN");
        }
      });

      const closeButton = document.createElement("button");
      closeButton.type = "button";
      closeButton.textContent = uiText("action.close", "CLOSE");
      closeButton.addEventListener("click", closeInlineGame);

      toolbar.append(fullscreenButton, closeButton);
      cover.replaceChildren(frame, toolbar);


    });
  }

  return article;
}

async function loadGithubGames() {
  const grid = document.querySelector("#github-games-grid");
  const status = document.querySelector("#github-games-status");
  const previousButton = document.querySelector("#github-games-prev");
  const nextButton = document.querySelector("#github-games-next");

  if (
    !grid ||
    !status ||
    !previousButton ||
    !nextButton
  ) return;

  previousButton.addEventListener("click", () => {
    if (githubGamesPageIndex <= 0) return;
    githubGamesPageIndex -= 1;
    renderGithubGamesPage();
  });

  nextButton.addEventListener("click", () => {
    const pageCount = Math.max(
      1,
      Math.ceil(
        githubGames.length / githubGamesItemsPerPage()
      )
    );

    if (githubGamesPageIndex >= pageCount - 1) return;
    githubGamesPageIndex += 1;
    renderGithubGamesPage();
  });

  status.textContent = uiText("status.github", "CONNECTING TO GITHUB…");

  try {
    const requestUrl =
      `${GITHUB_GAMES_DATABASE}?v=${Date.now()}`;

    const response = await fetch(requestUrl, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(
        `GitHub respondió con el estado ${response.status}`
      );
    }

    const database = await response.json();
    githubGames = Array.isArray(database.games)
      ? database.games
      : [];

    githubGamesPageIndex = 0;

    if (!githubGames.length) {
      status.textContent =
        `${uiText("catalog.empty", "NO PROJECTS DEFINED")} IN DATA/PROJECTS.JSON`;
      grid.replaceChildren();
      renderGithubGamesPage();
      return;
    }

    renderGithubGamesPage();

    status.textContent = formatUiText("games.loaded", { count: githubGames.length });

    status.classList.add("loaded");
  } catch (error) {
    console.error(
      "No se pudo cargar DATA/projects.json:",
      error
    );

    githubGames = [];
    renderGithubGamesPage();

    status.textContent =
      `${uiText("catalog.error", "ERROR LOADING CATALOGUE")} · GITHUB`;

    grid.innerHTML = `
      <article class="github-catalogue-error">
        <h3>${uiText("catalog.connect", "COULD NOT CONNECT")}</h3>
        <p>
          Comprueba que exista
          <strong>DATA/projects.json</strong>
          en la rama <strong>main</strong>.
        </p>

        <a
          class="terminal-link"
          href="${GITHUB_GAMES_REPOSITORY}/blob/main/DATA/projects.json"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${uiText("catalog.check", "CHECK FILE")}
        </a>
      </article>
    `;
  }
}


/* =========================================================
   CATÁLOGO DE PROYECTOS WEB DESDE GITHUB
========================================================= */

function createWebProjectUrls(project) {
  const hasFolder = Boolean(project.folder);
  const encodedFolder = hasFolder
    ? encodeGitHubPath(project.folder)
    : "";

  const imageFile = project.image || "Portada.png";

  return {
    github:
      project.github ||
      (hasFolder
        ? `${GITHUB_WEB_REPOSITORY}/tree/main/${encodedFolder}`
        : GITHUB_WEB_REPOSITORY),

    image:
      project.imageUrl ||
      (hasFolder
        ? `${GITHUB_WEB_RAW}/${encodedFolder}/${encodeURIComponent(imageFile)}`
        : ""),

    readme:
      project.readme ||
      (hasFolder
        ? `${GITHUB_WEB_REPOSITORY}/blob/main/${encodedFolder}/README.md`
        : "")
  };
}

let githubWebProjects = [];
let githubWebPageIndex = 0;

function githubWebItemsPerPage() {
  return window.matchMedia("(max-width: 820px)").matches ? 1 : 2;
}

function renderGithubWebPage() {
  const grid = document.querySelector("#github-web-grid");
  const pageLabel = document.querySelector("#github-web-page");
  const previousButton = document.querySelector("#github-web-prev");
  const nextButton = document.querySelector("#github-web-next");

  if (!grid || !pageLabel || !previousButton || !nextButton) return;

  const itemsPerPage = githubWebItemsPerPage();
  const pageCount = Math.max(
    1,
    Math.ceil(githubWebProjects.length / itemsPerPage)
  );

  githubWebPageIndex = Math.min(githubWebPageIndex, pageCount - 1);

  const start = githubWebPageIndex * itemsPerPage;
  const visibleProjects = githubWebProjects.slice(
    start,
    start + itemsPerPage
  );

  grid.replaceChildren();

  visibleProjects.forEach((project, visibleIndex) => {
    grid.appendChild(
      createWebProjectCard(project, start + visibleIndex)
    );
  });

  pageLabel.textContent = githubWebProjects.length
    ? `${githubWebPageIndex + 1} / ${pageCount}`
    : "0 / 0";

  previousButton.disabled = githubWebPageIndex <= 0;
  nextButton.disabled = githubWebPageIndex >= pageCount - 1;
}

function createWebProjectCard(project, index) {
  const urls = createWebProjectUrls(project);
  const tags = Array.isArray(project.tags) ? project.tags : [];
  const projectType = project.type || "WEB";

  const article = document.createElement("article");
  article.className = "github-game-card web-project-card";

  const readmeButton = urls.readme
    ? `
      <a
        class="terminal-link secondary-link"
        href="${escapeProjectText(urls.readme)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        ${escapeProjectText(uiText("action.readme", "VIEW README"))}
      </a>
    `
    : "";

  const webEmbedUrl = project.embedUrl || project.playUrl || "";

  const webPlayButton = webEmbedUrl
    ? `
      <button
        type="button"
        class="terminal-link play-link inline-play-button"
        data-web-inline-play
      >
        ${escapeProjectText(currentUiLanguage === "es" ? (project.playLabel || "PROBAR EN NAVEGADOR") : uiText("action.play", "PLAY ONLINE"))}
      </button>
    `
    : "";

  const demoButton = project.demo
    ? `
      <a
        class="terminal-link gameplay-link"
        href="${escapeProjectText(project.demo)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        ${escapeProjectText(uiText("action.demo", "VIEW DEMO"))}
      </a>
    `
    : "";

  article.innerHTML = `
    <div class="github-game-cover">
      <img
        ${urls.image ? `src="${escapeProjectText(urls.image)}"` : ""}
        alt="Portada de ${escapeProjectText(project.title)}"
        loading="lazy"
      >

      <div class="github-game-cover-fallback" aria-hidden="true" hidden>
        ${escapeProjectText(uiText("cover.pending", "COVER PENDING"))}
      </div>
    </div>

    <div class="github-game-content">
      <p class="project-code">
        WEB_${String(index + 1).padStart(3, "0")}
        · ${escapeProjectText(localizedProjectValue("web", project, "status", currentUiLanguage === "es" ? "PROYECTO" : currentUiLanguage === "de" ? "PROJEKT" : "PROJECT"))}
      </p>

      <h3>${escapeProjectText(localizedProjectValue("web", project, "title", uiText("project.untitled", "Untitled project")))}</h3>

      <p class="github-game-engine">
        ${escapeProjectText(projectType)}
      </p>

      <p class="github-game-description">
        ${escapeProjectText(localizedProjectValue("web", project, "description", currentUiLanguage === "es" ? "Sin descripción disponible." : currentUiLanguage === "de" ? "Keine Beschreibung verfügbar." : "No description available."))}
      </p>

      <div class="tech-list">
        ${tags
      .map((tag) => `<span>${escapeProjectText(tag)}</span>`)
      .join("")}
      </div>

      <div class="project-actions">
        <a
          class="terminal-link"
          href="${escapeProjectText(urls.github)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${escapeProjectText(uiText("action.project", "VIEW PROJECT"))}
        </a>
        ${readmeButton}
        ${webPlayButton}
        ${demoButton}
      </div>
    </div>
  `;

  const cover = article.querySelector(".github-game-cover");
  const image = article.querySelector("img");
  const fallback = article.querySelector(".github-game-cover-fallback");
  const playControl = article.querySelector("[data-web-inline-play]");

  const showImage = () => {
    if (cover.classList.contains("inline-game-active")) return;
    image.hidden = false;
    fallback.hidden = true;
  };

  const showFallback = () => {
    if (cover.classList.contains("inline-game-active")) return;
    image.hidden = true;
    fallback.hidden = false;
  };

  image.addEventListener("load", showImage);
  image.addEventListener("error", showFallback);

  if (image.complete) {
    image.naturalWidth > 0 ? showImage() : showFallback();
  }

  if (playControl && webEmbedUrl) {
    ensureInlineGameStyles();
    let projectOpen = false;
    let expandedPlaceholder = null;
    let originalParent = null;
    let originalNextSibling = null;

    const restoreCoverToCard = () => {
      cover.classList.remove("inline-game-expanded");
      if (expandedPlaceholder?.parentNode) {
        expandedPlaceholder.parentNode.insertBefore(cover, expandedPlaceholder);
        expandedPlaceholder.remove();
      } else if (originalParent) {
        originalParent.insertBefore(cover, originalNextSibling);
      }
      expandedPlaceholder = null;
      originalParent = null;
      originalNextSibling = null;
      document.body.style.overflow = "";
    };

    const closeWebProject = () => {
      restoreCoverToCard();
      cover.querySelector(".inline-game-frame")?.remove();
      cover.querySelector(".inline-game-toolbar")?.remove();
      cover.classList.remove("inline-game-active");
      projectOpen = false;
      playControl.textContent = currentUiLanguage === "es" ? (project.playLabel || "PROBAR EN NAVEGADOR") : uiText("action.play", "PLAY ONLINE");
      image.naturalWidth > 0 ? showImage() : showFallback();
    };

    playControl.addEventListener("click", () => {
      if (projectOpen) {
        closeWebProject();
        return;
      }

      projectOpen = true;
      image.hidden = true;
      fallback.hidden = true;
      cover.classList.add("inline-game-active");
      playControl.textContent = uiText("action.closeproject", "CLOSE PROJECT");

      const frame = document.createElement("iframe");
      frame.className = "inline-game-frame";
      frame.src = webEmbedUrl;
      frame.title = `Probar ${project.title || "proyecto web"}`;
      frame.loading = "eager";
      frame.allow = "autoplay; fullscreen; gamepad; clipboard-read; clipboard-write";
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

      const toolbar = document.createElement("div");
      toolbar.className = "inline-game-toolbar";

      const fullscreenButton = document.createElement("button");
      fullscreenButton.type = "button";
      fullscreenButton.textContent = uiText("action.fullscreen", "FULL SCREEN");
      fullscreenButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const expanded = cover.classList.contains("inline-game-expanded");
        if (!expanded) {
          originalParent = cover.parentNode;
          originalNextSibling = cover.nextSibling;
          expandedPlaceholder = document.createComment("posición original del proyecto web");
          originalParent.insertBefore(expandedPlaceholder, cover);
          document.body.appendChild(cover);
          cover.classList.add("inline-game-expanded");
          document.body.style.overflow = "hidden";
          fullscreenButton.textContent = uiText("action.exitfullscreen", "EXIT FULL SCREEN");
        } else {
          restoreCoverToCard();
          fullscreenButton.textContent = uiText("action.fullscreen", "FULL SCREEN");
        }
      });

      const closeButton = document.createElement("button");
      closeButton.type = "button";
      closeButton.textContent = uiText("action.close", "CLOSE");
      closeButton.addEventListener("click", closeWebProject);

      toolbar.append(fullscreenButton, closeButton);
      cover.replaceChildren(frame, toolbar);
    });
  }

  return article;
}

async function fetchWebProjectsDatabase() {
  const sources = [
    `${LOCAL_WEB_DATABASE}?v=${Date.now()}`,
    `${GITHUB_WEB_DATABASE}?v=${Date.now()}`
  ];

  let lastError = null;

  for (const source of sources) {
    try {
      const response = await fetch(source, { cache: "no-store" });

      if (!response.ok) {
        throw new Error(`Respuesta ${response.status} desde ${source}`);
      }

      return await response.json();
    } catch (error) {
      lastError = error;
      console.warn(`No se pudo cargar el catálogo web desde ${source}`, error);
    }
  }

  throw lastError || new Error("No se pudo cargar el catálogo web");
}

async function loadGithubWebProjects() {
  const grid = document.querySelector("#github-web-grid");
  const status = document.querySelector("#github-web-status");
  const previousButton = document.querySelector("#github-web-prev");
  const nextButton = document.querySelector("#github-web-next");

  if (!grid || !status || !previousButton || !nextButton) return;

  previousButton.addEventListener("click", () => {
    if (githubWebPageIndex <= 0) return;
    githubWebPageIndex -= 1;
    renderGithubWebPage();
  });

  nextButton.addEventListener("click", () => {
    const pageCount = Math.max(
      1,
      Math.ceil(githubWebProjects.length / githubWebItemsPerPage())
    );

    if (githubWebPageIndex >= pageCount - 1) return;
    githubWebPageIndex += 1;
    renderGithubWebPage();
  });

  status.textContent = uiText("status.web", "CONNECTING TO WEB CATALOGUE…");

  try {
    const database = await fetchWebProjectsDatabase();

    githubWebProjects = Array.isArray(database.projects)
      ? database.projects
      : [];

    githubWebPageIndex = 0;

    if (!githubWebProjects.length) {
      status.textContent =
        `${uiText("catalog.empty", "NO PROJECTS DEFINED")} IN DATA/WEB-PROJECTS.JSON`;
      renderGithubWebPage();
      return;
    }

    renderGithubWebPage();

    status.textContent = formatUiText("web.loaded", { count: githubWebProjects.length });

    status.classList.add("loaded");
  } catch (error) {
    console.error("No se pudo cargar DATA/web-projects.json:", error);

    githubWebProjects = [];
    renderGithubWebPage();

    status.textContent = `${uiText("catalog.error", "ERROR LOADING CATALOGUE")} · WEB`;

    grid.innerHTML = `
      <article class="github-catalogue-error">
        <h3>${uiText("catalog.connect", "COULD NOT CONNECT")}</h3>
        <p>
          Comprueba que exista
          <strong>DATA/web-projects.json</strong>
          en la rama <strong>main</strong>.
        </p>

        <a
          class="terminal-link"
          href="${GITHUB_WEB_REPOSITORY}/blob/main/DATA/web-projects.json"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${uiText("catalog.check", "CHECK FILE")}
        </a>
      </article>
    `;
  }
}

/* =========================================================
   ARTSTATION // JSON LOCAL + CARRUSEL RESPONSIVE
========================================================= */

const ARTSTATION_API_URL = "/api/artstation-projects";
const ARTSTATION_RSS_URL = "https://nachoslkn.artstation.com/rss";

let artstationProjects = [];
let artstationPageIndex = 0;

function artstationItemsPerPage() {
  return window.matchMedia("(max-width: 820px)").matches ? 1 : 2;
}

function cleanArtstationTitle(title) {
  return String(title || "Proyecto 3D")
    .replace(/\s+by\s+Nacho\s+SLKN\s*$/i, "")
    .trim();
}

function plainTextFromHtml(html) {
  const documentFragment = new DOMParser().parseFromString(
    String(html || ""),
    "text/html"
  );

  return documentFragment.body.textContent
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeRss2JsonItem(item) {
  const html = item.content || item.description || "";
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const images = [...parsed.querySelectorAll("img")]
    .map((image) => image.src)
    .filter(Boolean);

  return {
    title: cleanArtstationTitle(item.title),
    description: plainTextFromHtml(item.description),
    link: item.link || item.guid || "",
    pubDate: item.pubDate || "",
    images
  };
}

async function fetchArtstationProjects() {
  const localResponse = await fetch(
    `./data/artstation-projects.json?v=${Date.now()}`,
    { cache: "no-store" }
  );

  if (!localResponse.ok) {
    throw new Error(
      `No se pudo cargar data/artstation-projects.json: ${localResponse.status}`
    );
  }

  const localData = await localResponse.json();
  return Array.isArray(localData.projects) ? localData.projects : [];
}

function createArtstationCard(project) {
  const article = document.createElement("article");
  article.className = "artstation-card";
  const images = Array.isArray(project.images)
    ? project.images.filter(Boolean)
    : [];
  const imageUrl = images[0] || "";
  const hasImageCarousel = images.length > 1;
  const videoEmbed = String(project.videoEmbed || "").trim();
  const date = project.pubDate
    ? new Intl.DateTimeFormat(currentUiLanguage === "es" ? "es-ES" : currentUiLanguage === "de" ? "de-DE" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "2-digit"
    }).format(new Date(project.pubDate))
    : uiText("date.missing", "DATE NOT PROVIDED");
  article.innerHTML = `
    <div class="artstation-card-media">
      ${videoEmbed
      ? `<iframe
            class="artstation-video"
            src="${escapeProjectText(videoEmbed)}"
            title="${escapeProjectText(project.title || "Vídeo de ArtStation")}"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen
          ></iframe>`
      : imageUrl
        ? `<img
              class="artstation-gallery-image"
              src="${escapeProjectText(imageUrl)}"
              alt="${escapeProjectText(project.title)}"
              loading="lazy">`
        : ""}
      ${!videoEmbed && hasImageCarousel
        ? `<div class="artstation-image-controls">
            <button
              class="artstation-image-prev"
              type="button"
              aria-label="Previous image">←</button>
            <span class="artstation-image-page">1 / ${images.length}</span>
            <button
              class="artstation-image-next"
              type="button"
              aria-label="Next image">→</button>
          </div>`
        : ""}
      <div class="artstation-media-fallback" ${videoEmbed || imageUrl ? "hidden" : ""}>
        ARTSTATION
      </div>
    </div>
    <div class="artstation-card-content">
      <p class="artstation-date">${escapeProjectText(date)}</p>
      <h3>${escapeProjectText(project.title || "Proyecto 3D")}</h3>
      <p class="artstation-description">
        ${escapeProjectText(localizedProjectValue("artstation", project, "description", currentUiLanguage === "es" ? "Sin descripción publicada." : currentUiLanguage === "de" ? "Keine Beschreibung veröffentlicht." : "No description published."))}
      </p>
    </div>
  `;
  const image = article.querySelector(".artstation-gallery-image");
  const fallback = article.querySelector(".artstation-media-fallback");
  if (image) {
    const showImage = () => {
      image.hidden = false;
      fallback.hidden = true;
    };
    const showFallback = () => {
      image.hidden = true;
      fallback.hidden = false;
    };
    image.addEventListener("load", showImage);
    image.addEventListener("error", showFallback);
    if (image.complete) {
      image.naturalWidth > 0 ? showImage() : showFallback();
    }
    if (hasImageCarousel) {
      const previousButton = article.querySelector(".artstation-image-prev");
      const nextButton = article.querySelector(".artstation-image-next");
      const pageLabel = article.querySelector(".artstation-image-page");
      let imageIndex = 0;
      const renderImage = () => {
        image.src = images[imageIndex];
        image.alt = `${project.title || "ArtStation"} - ${imageIndex + 1}`;
        pageLabel.textContent = `${imageIndex + 1} / ${images.length}`;
      };
      previousButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        imageIndex = (imageIndex - 1 + images.length) % images.length;
        renderImage();
      });
      nextButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        imageIndex = (imageIndex + 1) % images.length;
        renderImage();
      });
    }
  }
  return article;
}function renderArtstationPage() {
  const grid = document.querySelector("#artstation-grid");
  const pageLabel = document.querySelector("#artstation-page");
  const previousButton = document.querySelector("#artstation-prev");
  const nextButton = document.querySelector("#artstation-next");

  if (!grid || !pageLabel || !previousButton || !nextButton) return;

  const itemsPerPage = artstationItemsPerPage();
  const pageCount = Math.max(1, Math.ceil(artstationProjects.length / itemsPerPage));
  artstationPageIndex = Math.min(artstationPageIndex, pageCount - 1);

  const start = artstationPageIndex * itemsPerPage;
  const visibleProjects = artstationProjects.slice(start, start + itemsPerPage);

  grid.replaceChildren();
  visibleProjects.forEach((project) => {
    grid.appendChild(createArtstationCard(project));
  });

  pageLabel.textContent = artstationProjects.length
    ? `${artstationPageIndex + 1} / ${pageCount}`
    : "0 / 0";

  previousButton.disabled = artstationPageIndex <= 0;
  nextButton.disabled = artstationPageIndex >= pageCount - 1;
}

async function loadArtstationProjects() {
  const status = document.querySelector("#artstation-status");
  const grid = document.querySelector("#artstation-grid");
  const previousButton = document.querySelector("#artstation-prev");
  const nextButton = document.querySelector("#artstation-next");

  if (!status || !grid || !previousButton || !nextButton) return;

  previousButton.addEventListener("click", () => {
    if (artstationPageIndex <= 0) return;
    artstationPageIndex -= 1;
    renderArtstationPage();
  });

  nextButton.addEventListener("click", () => {
    const pageCount = Math.ceil(
      artstationProjects.length / artstationItemsPerPage()
    );

    if (artstationPageIndex >= pageCount - 1) return;
    artstationPageIndex += 1;
    renderArtstationPage();
  });

  status.textContent = uiText("status.artstation", "CONNECTING TO ARTSTATION…");

  try {
    artstationProjects = await fetchArtstationProjects();
    artstationPageIndex = 0;

    if (!artstationProjects.length) {
      status.textContent = uiText("art.empty", "NO PROJECTS PUBLISHED ON ARTSTATION");
      grid.innerHTML = `
        <article class="artstation-empty">
          ${uiText("art.emptydesc", "No projects were found in the public feed.")}
        </article>
      `;
      return;
    }

    status.textContent = formatUiText("art.loaded", { count: artstationProjects.length });
    status.classList.add("loaded");
    renderArtstationPage();
  } catch (error) {
    console.error("No se pudo cargar ArtStation:", error);
    status.textContent = uiText("art.error", "ERROR LOADING ARTSTATION");
    grid.innerHTML = `
      <article class="artstation-error">
        <h3>${uiText("catalog.connect", "COULD NOT CONNECT")}</h3>
        <p>${uiText("art.errordesc", "Check your connection or open the profile directly.")}</p>
        <a class="terminal-link"
           href="https://www.artstation.com/nachoslkn"
           target="_blank" rel="noopener noreferrer">
          ${uiText("action.artstation", "VISIT ARTSTATION")}
        </a>
      </article>
    `;
  }
}

/* =========================================================
   RESPONSIVE CAROUSELS
   Preserve the current project when mobile browser chrome
   changes the viewport height. Re-render only when crossing
   the 820px mobile/desktop breakpoint.
========================================================= */

const portfolioBreakpoint = window.matchMedia("(max-width: 820px)");

let previousPortfolioMobileState = portfolioBreakpoint.matches;
let previousGithubGamesItemsPerPage = githubGamesItemsPerPage();
let previousGithubWebItemsPerPage = githubWebItemsPerPage();
let previousArtstationItemsPerPage = artstationItemsPerPage();

let portfolioResizeTimer = null;

window.addEventListener("resize", () => {
  window.clearTimeout(portfolioResizeTimer);

  portfolioResizeTimer = window.setTimeout(() => {
    const isMobile = portfolioBreakpoint.matches;

    // Mobile browsers frequently fire resize events when their
    // address/navigation bars appear or disappear. If the layout
    // breakpoint has not changed, keep every carousel untouched.
    if (isMobile === previousPortfolioMobileState) return;

    previousPortfolioMobileState = isMobile;

    if (githubGames.length) {
      const currentItemIndex =
        githubGamesPageIndex * previousGithubGamesItemsPerPage;

      const nextItemsPerPage = githubGamesItemsPerPage();

      githubGamesPageIndex = Math.floor(
        currentItemIndex / nextItemsPerPage
      );

      previousGithubGamesItemsPerPage = nextItemsPerPage;
      renderGithubGamesPage();
    } else {
      previousGithubGamesItemsPerPage = githubGamesItemsPerPage();
    }

    if (githubWebProjects.length) {
      const currentItemIndex =
        githubWebPageIndex * previousGithubWebItemsPerPage;

      const nextItemsPerPage = githubWebItemsPerPage();

      githubWebPageIndex = Math.floor(
        currentItemIndex / nextItemsPerPage
      );

      previousGithubWebItemsPerPage = nextItemsPerPage;
      renderGithubWebPage();
    } else {
      previousGithubWebItemsPerPage = githubWebItemsPerPage();
    }

    if (artstationProjects.length) {
      const currentItemIndex =
        artstationPageIndex * previousArtstationItemsPerPage;

      const nextItemsPerPage = artstationItemsPerPage();

      artstationPageIndex = Math.floor(
        currentItemIndex / nextItemsPerPage
      );

      previousArtstationItemsPerPage = nextItemsPerPage;
      renderArtstationPage();
    } else {
      previousArtstationItemsPerPage = artstationItemsPerPage();
    }
  }, 180);
});


/* =========================================================
   PDF.JS: VISTA PREVIA SIN DESCARGA AUTOMÁTICA
========================================================= */

async function renderPdfPreview(pdfUrl, canvasId, statusId) {
  const canvasElement = document.getElementById(canvasId);
  const statusElement = document.getElementById(statusId);

  if (!canvasElement || !statusElement) return;

  try {
    const pdfjs = await import(
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs"
    );

    pdfjs.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";

    const document = await pdfjs.getDocument(pdfUrl).promise;
    const page = await document.getPage(1);

    const baseViewport = page.getViewport({ scale: 1 });
    const desiredWidth = 1100;
    const scale = desiredWidth / baseViewport.width;
    const viewport = page.getViewport({ scale });

    const outputScale = Math.min(window.devicePixelRatio || 1, 1.5);

    canvasElement.width = Math.floor(viewport.width * outputScale);
    canvasElement.height = Math.floor(viewport.height * outputScale);

    const context = canvasElement.getContext("2d");
    context.setTransform(outputScale, 0, 0, outputScale, 0, 0);

    await page.render({
      canvasContext: context,
      viewport
    }).promise;

    statusElement.classList.add("hidden");
  } catch (error) {
    console.error(`No se pudo mostrar ${pdfUrl}:`, error);
    statusElement.textContent =
      "No se pudo cargar la vista previa. Usa el botón ABRIR.";
  }
}

const cvDocuments = [
  { code: "EN", title: "English résumé", label: "ENGLISH RÉSUMÉ", pdf: "cv/Curriculum_EN.pdf", flag: "./img/languages/flag-en.svg", flagAlt: "English flag", openText: "OPEN ↗", loadingText: "Loading preview…" },
  { code: "ES", title: "Currículum en español", label: "CURRÍCULUM EN ESPAÑOL", pdf: "cv/Curriculum_ES.pdf", flag: "./img/languages/flag-es.svg", flagAlt: "Bandera de España", openText: "ABRIR ↗", loadingText: "Cargando vista previa…" },
  { code: "DE", title: "Lebenslauf auf Deutsch", label: "DEUTSCHER LEBENSLAUF", pdf: "cv/Curriculum_DE.pdf", flag: "./img/languages/flag-de.svg", flagAlt: "Deutsche Flagge", openText: "ÖFFNEN ↗", loadingText: "Vorschau wird geladen…" }
];

let currentCvIndex = 0;

async function renderCurrentCv() {
  const cv = cvDocuments[currentCvIndex];
  const title = document.getElementById("cv-language-title");
  const language = document.getElementById("cv-current-language");
  const page = document.getElementById("cv-page");
  const flag = document.getElementById("cv-language-flag");
  const openLink = document.getElementById("cv-open-link");
  const canvas = document.getElementById("cv-preview");
  const status = document.getElementById("cv-status");

  if (!title || !language || !page || !flag || !openLink || !canvas || !status) return;

  title.textContent = cv.title;
  language.textContent = cv.label;
  page.textContent = `${currentCvIndex + 1} / ${cvDocuments.length}`;
  flag.src = cv.flag;
  flag.alt = cv.flagAlt;
  openLink.href = cv.pdf;
  openLink.textContent = cv.openText;
  status.textContent = cv.loadingText;
  status.classList.remove("hidden");

  const context = canvas.getContext("2d");
  context?.clearRect(0, 0, canvas.width, canvas.height);

  await renderPdfPreview(cv.pdf, "cv-preview", "cv-status");
}

window.addEventListener("DOMContentLoaded", () => {
  loadGithubGames();
  loadGithubWebProjects();
  loadArtstationProjects();

  document.getElementById("cv-prev")?.addEventListener("click", () => {
    currentCvIndex = (currentCvIndex - 1 + cvDocuments.length) % cvDocuments.length;
    renderCurrentCv();
  });

  document.getElementById("cv-next")?.addEventListener("click", () => {
    currentCvIndex = (currentCvIndex + 1) % cvDocuments.length;
    renderCurrentCv();
  });

  renderCurrentCv();
});

/* =========================================================
   RESPONSIVE Y RENDER
========================================================= */

function resizeRenderer() {
  const width = hero?.clientWidth || window.innerWidth;
  const height = hero?.clientHeight || window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.setSize(width, height, false);
}

resizeRenderer();
window.addEventListener("resize", resizeRenderer);

const clock = new THREE.Clock();

function render() {
  requestAnimationFrame(render);

  const delta = clock.getDelta();
  const time = clock.elapsedTime;
  if (animationMixer) animationMixer.update(delta);

  if (model) {
    model.position.y = Math.sin(time * 0.7) * 0.025;
  }

  greenLight.intensity =
    20 + Math.sin(time * 2.4) * 1.6;
  if (customScreen && customScreen.visible) {
    /*
      La pantalla permanece completamente opaca.
      El efecto holográfico se limita a la entrada y salida.
    */
    customScreen.material.opacity = Math.max(
      customScreen.material.opacity,
      screenEffectStrength > 0 ? customScreen.material.opacity : 1
    );
  }

  controls.update();

  renderer.render(scene, camera);
}

selectSection(0);
render();


/* =========================================================
   CARRUSEL DE PROYECTOS DESTACADOS
   - 2 tarjetas por página en escritorio.
   - 1 tarjeta por página en móvil.
========================================================= */

function ensureFeaturedProjectsStyles() {
  if (document.querySelector("#featured-projects-styles")) return;

  const style = document.createElement("style");
  style.id = "featured-projects-styles";
  style.textContent = `
    /*
      El carrusel destacado replica la lógica visual del carrusel
      de PROYECTOS Y CÓDIGO: panel centrado, controles arriba
      y dos tarjetas por página.
    */
    .featured-projects-toolbar,
    .featured-projects-grid {
      position: relative;
      z-index: 1;
      width: min(1180px, 100%);
      margin-inline: auto;
    }

    .featured-projects-toolbar {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 14px;
      margin-bottom: 22px;
    }

    .featured-projects-toolbar button {
      width: 48px;
      height: 44px;
      border: 1px solid #63ff67;
      background: transparent;
      color: #baff9e;
      font: inherit;
      cursor: pointer;
    }

    .featured-projects-toolbar button:hover:not(:disabled),
    .featured-projects-toolbar button:focus-visible:not(:disabled) {
      background: #63ff67;
      color: #001804;
    }

    .featured-projects-toolbar button:disabled {
      opacity: 0.35;
      cursor: default;
    }

    #featured-projects-page {
      min-width: 58px;
      text-align: center;
      color: #baff9e;
    }

    .featured-projects-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      align-items: stretch;
    }

    /*
      IMPORTANTE: .project-card tiene display:grid en style.css.
      Eso anulaba visualmente el atributo hidden del carrusel.
    */
    .featured-projects-grid .featured-project[hidden] {
      display: none !important;
    }

    /*
      Dentro del carrusel cada destacado se comporta como las
      tarjetas de PROYECTOS Y CÓDIGO: vídeo arriba, contenido abajo.
    */
    .featured-projects-grid .featured-project {
      width: 100%;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: 1fr;
      grid-template-rows: auto 1fr;
      gap: 0;
      overflow: hidden;
      border: 1px solid rgba(124, 255, 114, 0.32);
      background: rgba(1, 10, 4, 0.82);
      box-shadow: inset 0 0 35px rgba(124, 255, 114, 0.025);
    }

    .featured-projects-grid .featured-project .project-screen {
      min-height: 0;
      padding: 10px;
      margin: 0;
      border: 0;
      border-bottom: 1px solid rgba(124, 255, 114, 0.24);
      aspect-ratio: 16 / 9;
    }

    .featured-projects-grid .featured-project .video-frame,
    .featured-projects-grid .featured-project .project-video {
      width: 100%;
      height: 100%;
      min-height: 0;
      aspect-ratio: 16 / 9;
    }

    .featured-projects-grid .featured-project .project-info {
      align-self: stretch;
      padding: clamp(22px, 3vw, 32px);
    }

    .featured-projects-grid .featured-project .project-info h3 {
      margin: 0 0 8px;
      font-size: clamp(1.55rem, 3vw, 2.7rem);
    }

    .featured-projects-grid .featured-project .project-features {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      font-size: 0.9rem;
    }

    @media (max-width: 820px) {
      .featured-projects-grid {
        grid-template-columns: 1fr;
      }

      .featured-projects-toolbar {
        justify-content: space-between;
      }

      .featured-projects-grid .featured-project .project-features {
        grid-template-columns: 1fr;
      }
    }
  `;

  document.head.appendChild(style);
}

function setupFeaturedProjectsCarousel() {
  const grid = document.querySelector("#featured-projects-grid");
  const previousButton = document.querySelector("#featured-projects-prev");
  const nextButton = document.querySelector("#featured-projects-next");
  const pageLabel = document.querySelector("#featured-projects-page");

  if (!grid || !previousButton || !nextButton || !pageLabel) return;

  ensureFeaturedProjectsStyles();

  const cards = Array.from(grid.querySelectorAll(".featured-project"));
  let pageIndex = 0;

  const itemsPerPage = () =>
    window.matchMedia("(max-width: 820px)").matches ? 1 : 2;

  const render = () => {
    const perPage = itemsPerPage();
    const pageCount = Math.max(1, Math.ceil(cards.length / perPage));

    pageIndex = Math.min(pageIndex, pageCount - 1);

    const start = pageIndex * perPage;
    const end = start + perPage;

    cards.forEach((card, index) => {
      card.hidden = index < start || index >= end;
    });

    pageLabel.textContent = `${pageIndex + 1} / ${pageCount}`;
    previousButton.disabled = pageIndex === 0;
    nextButton.disabled = pageIndex >= pageCount - 1;
  };

  previousButton.addEventListener("click", () => {
    if (pageIndex <= 0) return;
    pageIndex -= 1;
    render();
  });

  nextButton.addEventListener("click", () => {
    const pageCount = Math.max(1, Math.ceil(cards.length / itemsPerPage()));
    if (pageIndex >= pageCount - 1) return;
    pageIndex += 1;
    render();
  });

  window.addEventListener("resize", render);
  render();
}

setupFeaturedProjectsCarousel();


/* =========================================================
   CARRUSELES DE TARJETAS
   Patrón común para demos jugables y certificaciones.
========================================================= */
function setupSectionCardCarousel({
  gridSelector,
  cardSelector,
  previousSelector,
  nextSelector,
  pageSelector,
  desktopItems = 2
}) {
  const grid = document.querySelector(gridSelector);
  const previousButton = document.querySelector(previousSelector);
  const nextButton = document.querySelector(nextSelector);
  const pageLabel = document.querySelector(pageSelector);
  if (!grid || !previousButton || !nextButton || !pageLabel) return;
  const cards = Array.from(grid.querySelectorAll(cardSelector));
  if (!cards.length) return;
  let pageIndex = 0;
  const itemsPerPage = () =>
    window.matchMedia("(max-width: 820px)").matches
      ? 1
      : desktopItems;
  const render = () => {
    const perPage = itemsPerPage();
    const pageCount = Math.max(1, Math.ceil(cards.length / perPage));
    pageIndex = Math.min(pageIndex, pageCount - 1);
    const start = pageIndex * perPage;
    const end = start + perPage;
    cards.forEach((card, index) => {
      card.hidden = index < start || index >= end;
    });
    pageLabel.textContent = `${pageIndex + 1} / ${pageCount}`;
    previousButton.disabled = pageIndex === 0;
    nextButton.disabled = pageIndex >= pageCount - 1;
  };
  previousButton.addEventListener("click", () => {
    if (pageIndex <= 0) return;
    pageIndex -= 1;
    render();
  });
  nextButton.addEventListener("click", () => {
    const pageCount = Math.max(
      1,
      Math.ceil(cards.length / itemsPerPage())
    );
    if (pageIndex >= pageCount - 1) return;
    pageIndex += 1;
    render();
  });
  window.addEventListener("resize", render);
  render();
}
setupSectionCardCarousel({
  gridSelector: ".playable-demos-grid",
  cardSelector: ".playable-demo-card",
  previousSelector: "#playable-demos-prev",
  nextSelector: "#playable-demos-next",
  pageSelector: "#playable-demos-page",
  desktopItems: 2
});
setupSectionCardCarousel({
  gridSelector: ".certifications-grid",
  cardSelector: ".certification-card",
  previousSelector: "#certifications-prev",
  nextSelector: "#certifications-next",
  pageSelector: "#certifications-page",
  desktopItems: 1
});
/* =========================================================
   DEMOS JUGABLES
   PyDew Valley se ejecuta dentro de la propia tarjeta.
========================================================= */

function ensurePlayableDemoStyles() {
  if (document.querySelector("#playable-demo-styles")) return;

  const style = document.createElement("style");
  style.id = "playable-demo-styles";
  style.textContent = `
    .playable-demos-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin-top: 24px;
    }

    .playable-demo-card {
      max-width: none;
    }

    .playable-demo-cover.inline-game-active {
      position: relative;
      aspect-ratio: 16 / 9;
      min-height: 360px;
      background: #000;
      overflow: hidden;
    }

    .playable-demo-cover .inline-game-frame {
      width: 100%;
      height: 100%;
      min-height: 360px;
      border: 0;
      display: block;
      background: #000;
    }

    .playable-demo-cover .inline-game-toolbar {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 5;
      display: flex;
      gap: 8px;
    }

    .playable-demo-cover.inline-game-expanded {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      min-height: 100vh;
      aspect-ratio: auto;
      z-index: 100000;
      background: #000;
    }

    .playable-demo-cover.inline-game-expanded .inline-game-frame {
      width: 100%;
      height: 100%;
      min-height: 100vh;
    }

    .playable-demo-cover.inline-game-expanded .inline-game-toolbar {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 100001;
    }

    .playable-demo-cover .inline-game-toolbar button {
      border: 1px solid #63ff67;
      background: rgba(0, 12, 3, 0.92);
      color: #baff9e;
      font: inherit;
      padding: 8px 12px;
      cursor: pointer;
    }

    .playable-demo-cover .inline-game-toolbar button:hover,
    .playable-demo-cover .inline-game-toolbar button:focus-visible {
      background: #63ff67;
      color: #001804;
    }

    @media (max-width: 820px) {
      .playable-demos-grid {
        grid-template-columns: 1fr;
      }

      .playable-demo-cover.inline-game-active,
      .playable-demo-cover .inline-game-frame {
        min-height: 240px;
      }
    }
  `;

  document.head.appendChild(style);
}

function setupPlayableDemos() {
  ensurePlayableDemoStyles();
  document
    .querySelectorAll("[data-playable-demo], [data-playable-demo-multiple]")
    .forEach((card) => {
      const cover = card.querySelector(".playable-demo-cover");
      const image = cover?.querySelector("img");
      const fallback = cover?.querySelector(".github-game-cover-fallback");
      if (!cover) return;
      const originalCoverChildren = Array.from(cover.childNodes);
      const singlePlayButton = card.querySelector("[data-demo-play]");
      const multiplePlayButtons = Array.from(
        card.querySelectorAll("[data-vr-demo-play]")
      );
      const playButtons = singlePlayButton
        ? [singlePlayButton]
        : multiplePlayButtons;
      if (!playButtons.length) return;
      playButtons.forEach((button) => {
        button.dataset.originalLabel = button.textContent.trim();
      });
      let gameOpen = false;
      let activeButton = null;
      let expandedPlaceholder = null;
      let originalParent = null;
      let originalNextSibling = null;
      const restoreCoverToCard = () => {
        cover.classList.remove("inline-game-expanded");
        if (expandedPlaceholder?.parentNode) {
          expandedPlaceholder.parentNode.insertBefore(
            cover,
            expandedPlaceholder
          );
          expandedPlaceholder.remove();
        } else if (originalParent) {
          originalParent.insertBefore(cover, originalNextSibling);
        }
        expandedPlaceholder = null;
        originalParent = null;
        originalNextSibling = null;
        document.body.style.overflow = "";
      };
      const showImage = () => {
        if (cover.classList.contains("inline-game-active")) return;
        if (image) image.hidden = false;
        if (fallback) fallback.hidden = true;
      };
      const showFallback = () => {
        if (cover.classList.contains("inline-game-active")) return;
        if (image) image.hidden = true;
        if (fallback) fallback.hidden = false;
      };
      image?.addEventListener("load", showImage);
      image?.addEventListener("error", showFallback);
      const restoreButtonLabels = () => {
        playButtons.forEach((button) => {
          button.textContent =
            button.dataset.originalLabel || "JUGAR ONLINE";
        });
      };
      const closeGame = () => {
        restoreCoverToCard();
        cover.classList.remove("inline-game-active");
        cover.replaceChildren(...originalCoverChildren);
        gameOpen = false;
        activeButton = null;
        restoreButtonLabels();
        if (image?.naturalWidth > 0) showImage();
        else showFallback();
      };
      const createGameViewer = (embedUrl, demoTitle) => {
        const frame = document.createElement("iframe");
        frame.className = "inline-game-frame";
        frame.src = embedUrl;
        frame.title = `Jugar a ${demoTitle}`;
        frame.loading = "eager";
        frame.allow =
          "autoplay; fullscreen; gamepad; clipboard-read; clipboard-write";
        frame.setAttribute(
          "referrerpolicy",
          "strict-origin-when-cross-origin"
        );
        const toolbar = document.createElement("div");
        toolbar.className = "inline-game-toolbar";
        const fullscreenButton = document.createElement("button");
        fullscreenButton.type = "button";
        fullscreenButton.textContent = uiText("action.fullscreen", "FULL SCREEN");
        fullscreenButton.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          const expanded =
            cover.classList.contains("inline-game-expanded");
          if (!expanded) {
            originalParent = cover.parentNode;
            originalNextSibling = cover.nextSibling;
            expandedPlaceholder = document.createComment(
              "posición original de la demo"
            );
            originalParent.insertBefore(
              expandedPlaceholder,
              cover
            );
            document.body.appendChild(cover);
            cover.classList.add("inline-game-expanded");
            document.body.style.overflow = "hidden";
            fullscreenButton.textContent =
              "SALIR DE PANTALLA COMPLETA";
          } else {
            restoreCoverToCard();
            fullscreenButton.textContent =
              "PANTALLA COMPLETA";
          }
        });
        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = uiText("action.close", "CLOSE");
        closeButton.addEventListener("click", closeGame);
        toolbar.append(fullscreenButton, closeButton);
        cover.replaceChildren(frame, toolbar);
      };
      playButtons.forEach((button) => {
        button.addEventListener("click", () => {
          const embedUrl =
            button.dataset.demoUrl ||
            card.dataset.embedUrl ||
            "";
          const demoTitle =
            button.dataset.demoTitle ||
            card.querySelector("h3")?.textContent.trim() ||
            "demo";
          if (!embedUrl) return;
          if (gameOpen && activeButton === button) {
            closeGame();
            return;
          }
          if (gameOpen && activeButton !== button) {
            restoreButtonLabels();
            activeButton = button;
            activeButton.textContent = "CERRAR JUEGO";
            const frame =
              cover.querySelector(".inline-game-frame");
            if (frame) {
              frame.src = embedUrl;
              frame.title = `Jugar a ${demoTitle}`;
            }
            return;
          }
          gameOpen = true;
          activeButton = button;
          if (image) image.hidden = true;
          if (fallback) fallback.hidden = true;
          cover.classList.add("inline-game-active");
          activeButton.textContent = "CERRAR JUEGO";
          createGameViewer(embedUrl, demoTitle);
        });
      });
    });
}
setupPlayableDemos();



/* =========================================================
   GLOBAL LANGUAGE SYSTEM · EN / ES / DE
   English is the default language on a first visit.
========================================================= */

const EXTRA_UI_TRANSLATIONS = {
  "en": {
    "nav.certifications": "Certifications",
    "code.certifications": "CREDENTIALS // VERIFIED TRAINING",
    "certifications.title": "Certifications",
    "certifications.desc": "Verified certificates and completed specialist training related to game development and interactive technologies.",
    "certifications.completed": "COMPLETED",
    "certifications.completion": "CERTIFICATE OF COMPLETION",
    "certifications.vr.title": "Expert in Virtual Reality with Unity and Google VR",
    "certifications.vr.desc": "Specialist training in virtual reality development with Unity and Google VR.",
    "certifications.cardbattler.title": "Unity Card Battler: Code a Deck-Building Card Game in C#",
    "certifications.cardbattler.desc": "Training in the development of a deck-building card battler with Unity and C#.",
    "certifications.cardbattler.date": "14 September 2026",
    "certifications.cardbattler.duration": "6.5 hours",
      "certifications.shadergraph.title": "Unity Shader Graph: Create Procedural Shaders & Dynamic FX",
      "certifications.shadergraph.desc": "Training in procedural shader creation and dynamic visual effects using Unity Shader Graph.",
      "certifications.shadergraph.date": "6 October 2026",
      "certifications.shadergraph.duration": "4.5 hours",
    "certifications.unityvr.desc": "Official Unity certification for VR development",
    "certifications.unityvr.date": "9 December 2026",
    "certifications.unityvr.expiresLabel": "EXPIRES",
    "certifications.unityvr.expires": "9 December 2031",
    "certifications.image": "VIEW CERTIFICATE ↗",
    "certifications.issuer": "ISSUER",
    "certifications.instructor": "INSTRUCTOR",
    "certifications.date": "ISSUED",
    "certifications.vr.date": "5 September 2026",
    "certifications.duration": "DURATION",
    "certifications.vr.duration": "6 hours",
    "certifications.credential": "CREDENTIAL ID",
    "certifications.verify": "VERIFY CERTIFICATE ↗",
    "certifications.pdf": "VIEW PDF ↗",

    "games.desc": "Projects, source code and playable demos organised by platform. The GitHub catalogue is automatically updated from DATA/projects.json.",
    "web.desc": "Frontend, backend and full-stack projects loaded automatically from DATA/web-projects.json.",
    "games.loaded": "{count} PROJECTS LOADED FROM GITHUB",
    "web.loaded": "{count} WEB PROJECTS LOADED",
    "catalog.empty": "NO PROJECTS DEFINED",
    "catalog.error": "ERROR LOADING CATALOGUE",
    "catalog.connect": "COULD NOT CONNECT",
    "catalog.check": "CHECK FILE",
    "action.project": "VIEW PROJECT",
    "action.codepc": "PC CODE",
    "action.codeweb": "WEB CODE",
    "action.readme": "VIEW README",
    "action.demo": "VIEW DEMO",
    "action.closegame": "CLOSE GAME",
    "action.closeproject": "CLOSE PROJECT",
    "action.fullscreen": "FULL SCREEN",
    "action.exitfullscreen": "EXIT FULL SCREEN",
    "action.close": "CLOSE",
    "cover.pending": "COVER PENDING",
    "project.untitled": "Untitled project",
    "engine.missing": "Engine not specified",
    "date.missing": "DATE NOT PROVIDED",
    "v10.ui": "New in-game UI / HUD",
    "v10.colliders": "Collider fixes",
    "v10.save": "Save & load + Continue",
    "v10.name": "Player name selection",
    "v10.pause": "Pause, options & controls",
    "v10.credits": "Credits & UI improvements",
    "v10.polish": "General polish & bug fixes",
    "v10.windows": "Windows executable",
    "v10.html": "HTML5 / Pygbag version",
    "v10.itch": "itch.io browser support",
    "code.archive": "ARCHIVE // PROJECT DATABASE",
    "code.games": "GAME DEVELOPMENT // LIVE DATABASE",
    "code.web": "WEB DEVELOPMENT // LIVE DATABASE",
    "code.visual": "3D & VISUALS // LIVE ARTSTATION FEED",
    "code.profile": "PERSONNEL FILE // PROFILE & CV",
    "code.partners": "PARTNERS // AFFILIATE PROGRAMS",
    "code.contact": "RADIO // OPEN CHANNEL",
    "hero.freehelp": "drag to rotate · wheel to zoom",
    "hero.screenhelp": "wheel to change section",
    "profile.focus": "FOCUS",
    "profile.game": "GAME DEVELOPMENT",
    "profile.web3d": "WEB / 3D",
    "profile.madrid": "MADRID, SPAIN",
    "collab.status": "COLLABORATION + AFFILIATE",
    "collab.affiliate": "AFFILIATE",
    "collab.affid": "AFFILIATE ID",
    "art.loaded": "{count} PROJECTS LOADED FROM ARTSTATION",
    "art.empty": "NO PROJECTS PUBLISHED ON ARTSTATION",
    "art.emptydesc": "No projects were found in the public feed.",
    "art.error": "ERROR LOADING ARTSTATION",
    "art.errordesc": "Check your connection or open the profile directly.",
    "page.title": "NachoSLKN | 3D Portfolio",
    "page.description": "Interactive NachoSLKN portfolio: web development, video games, 3D, projects and contact."
  },
  "es": {
    "nav.certifications": "Certificaciones",
    "code.certifications": "CREDENCIALES // FORMACIÓN VERIFICADA",
    "certifications.title": "Certificaciones",
    "certifications.desc": "Certificados verificables y formación especializada completada relacionada con el desarrollo de videojuegos y las tecnologías interactivas.",
    "certifications.completed": "COMPLETADO",
    "certifications.completion": "CERTIFICADO DE FINALIZACIÓN",
    "certifications.vr.title": "EXPERTO en Realidad Virtual con Unity y Google VR",
    "certifications.vr.desc": "Formación especializada en desarrollo de realidad virtual con Unity y Google VR.",
    "certifications.cardbattler.title": "Unity Card Battler: Programación de un juego de cartas Deck-Building en C#",
    "certifications.cardbattler.desc": "Formación en el desarrollo de un card battler de construcción de mazos con Unity y C#.",
    "certifications.cardbattler.date": "14 de septiembre de 2026",
    "certifications.cardbattler.duration": "6,5 horas",
      "certifications.shadergraph.title": "Unity Shader Graph: Creación de shaders procedurales y efectos dinámicos",
      "certifications.shadergraph.desc": "Formación en creación de shaders procedurales y efectos visuales dinámicos mediante Unity Shader Graph.",
      "certifications.shadergraph.date": "6 de octubre de 2026",
      "certifications.shadergraph.duration": "4,5 horas",
    "certifications.unityvr.desc": "Certificación oficial de Unity en desarrollo de realidad virtual",
    "certifications.unityvr.date": "9 de diciembre de 2026",
    "certifications.unityvr.expiresLabel": "CADUCA",
    "certifications.unityvr.expires": "9 de diciembre de 2031",
    "certifications.image": "VER CERTIFICADO ↗",
    "certifications.issuer": "ENTIDAD",
    "certifications.instructor": "INSTRUCTOR",
    "certifications.date": "FECHA",
    "certifications.vr.date": "5 de septiembre de 2026",
    "certifications.duration": "DURACIÓN",
    "certifications.vr.duration": "6 horas",
    "certifications.credential": "ID DE CREDENCIAL",
    "certifications.verify": "VERIFICAR CERTIFICADO ↗",
    "certifications.pdf": "VER PDF ↗",

    "games.desc": "Proyectos, código fuente y demos jugables organizados por plataforma. El catálogo de GitHub se actualiza automáticamente desde DATA/projects.json.",
    "web.desc": "Proyectos frontend, backend y full stack cargados automáticamente desde DATA/web-projects.json.",
    "games.loaded": "{count} PROYECTOS CARGADOS DESDE GITHUB",
    "web.loaded": "{count} PROYECTOS WEB CARGADOS",
    "catalog.empty": "NO HAY PROYECTOS DEFINIDOS",
    "catalog.error": "ERROR AL CARGAR EL CATÁLOGO",
    "catalog.connect": "NO SE PUDO CONECTAR",
    "catalog.check": "COMPROBAR ARCHIVO",
    "action.project": "VER PROYECTO",
    "action.codepc": "CÓDIGO PC",
    "action.codeweb": "CÓDIGO WEB",
    "action.readme": "VER README",
    "action.demo": "VER DEMO",
    "action.closegame": "CERRAR JUEGO",
    "action.closeproject": "CERRAR PROYECTO",
    "action.fullscreen": "PANTALLA COMPLETA",
    "action.exitfullscreen": "SALIR DE PANTALLA COMPLETA",
    "action.close": "CERRAR",
    "cover.pending": "PORTADA PENDIENTE",
    "project.untitled": "Proyecto sin título",
    "engine.missing": "Motor no indicado",
    "date.missing": "FECHA NO INDICADA",
    "v10.ui": "Nueva interfaz / HUD",
    "v10.colliders": "Correcciones de colliders",
    "v10.save": "Guardado y carga + Continuar",
    "v10.name": "Selección del nombre del jugador",
    "v10.pause": "Pausa, opciones y controles",
    "v10.credits": "Créditos y mejoras de interfaz",
    "v10.polish": "Pulido general y corrección de errores",
    "v10.windows": "Ejecutable para Windows",
    "v10.html": "Versión HTML5 / Pygbag",
    "v10.itch": "Compatibilidad con navegador en itch.io",
    "code.archive": "ARCHIVO // BASE DE DATOS DE PROYECTOS",
    "code.games": "DESARROLLO DE VIDEOJUEGOS // BASE DE DATOS EN VIVO",
    "code.web": "DESARROLLO WEB // BASE DE DATOS EN VIVO",
    "code.visual": "3D Y VISUALES // FEED DE ARTSTATION",
    "code.profile": "ARCHIVO PERSONAL // PERFIL Y CV",
    "code.partners": "COLABORADORES // PROGRAMAS DE AFILIACIÓN",
    "code.contact": "RADIO // CANAL ABIERTO",
    "hero.freehelp": "arrastra para rotar · rueda para zoom",
    "hero.screenhelp": "rueda para cambiar de sección",
    "profile.focus": "ENFOQUE",
    "profile.game": "DESARROLLO DE VIDEOJUEGOS",
    "profile.web3d": "WEB / 3D",
    "profile.madrid": "MADRID, ESPAÑA",
    "collab.status": "COLABORACIÓN + AFILIADO",
    "collab.affiliate": "AFILIADO",
    "collab.affid": "ID DE AFILIADO",
    "art.loaded": "{count} PROYECTOS CARGADOS DESDE ARTSTATION",
    "art.empty": "NO HAY PROYECTOS PUBLICADOS EN ARTSTATION",
    "art.emptydesc": "No se encontraron proyectos en el feed público.",
    "art.error": "ERROR AL CARGAR ARTSTATION",
    "art.errordesc": "Comprueba la conexión o abre directamente el perfil.",
    "page.title": "NachoSLKN | Portfolio 3D",
    "page.description": "Portfolio interactivo de NachoSLKN: desarrollo web, videojuegos, 3D, proyectos y contacto."
  },
  "de": {
    "nav.certifications": "Zertifizierungen",
    "code.certifications": "NACHWEISE // VERIFIZIERTE WEITERBILDUNG",
    "certifications.title": "Zertifizierungen",
    "certifications.desc": "Überprüfbare Zertifikate und abgeschlossene Fachweiterbildungen in Spieleentwicklung und interaktiven Technologien.",
    "certifications.completed": "ABGESCHLOSSEN",
    "certifications.completion": "ABSCHLUSSZERTIFIKAT",
    "certifications.vr.title": "Experte für Virtual Reality mit Unity und Google VR",
    "certifications.vr.desc": "Fachweiterbildung in der Entwicklung von Virtual Reality mit Unity und Google VR.",
    "certifications.cardbattler.title": "Unity Card Battler: Entwicklung eines Deckbuilding-Kartenspiels in C#",
    "certifications.cardbattler.desc": "Fachtraining zur Entwicklung eines Deckbuilding-Kartenkampfspiels mit Unity und C#.",
    "certifications.cardbattler.date": "14. September 2026",
    "certifications.cardbattler.duration": "6,5 Stunden",
      "certifications.shadergraph.title": "Unity Shader Graph: Prozedurale Shader und dynamische Effekte erstellen",
      "certifications.shadergraph.desc": "Training zur Erstellung prozeduraler Shader und dynamischer visueller Effekte mit Unity Shader Graph.",
      "certifications.shadergraph.date": "6. Oktober 2026",
      "certifications.shadergraph.duration": "4,5 Stunden",
    "certifications.unityvr.desc": "Offizielle Unity-Zertifizierung für VR-Entwicklung",
    "certifications.unityvr.date": "9. Dezember 2026",
    "certifications.unityvr.expiresLabel": "LÄUFT AB",
    "certifications.unityvr.expires": "9. Dezember 2031",
    "certifications.image": "ZERTIFIKAT ANSEHEN ↗",
    "certifications.issuer": "AUSSTELLER",
    "certifications.instructor": "DOZENT",
    "certifications.date": "AUSGESTELLT",
    "certifications.vr.date": "5. September 2026",
    "certifications.duration": "DAUER",
    "certifications.vr.duration": "6 Stunden",
    "certifications.credential": "NACHWEIS-ID",
    "certifications.verify": "ZERTIFIKAT PRÜFEN ↗",
    "certifications.pdf": "PDF ANSEHEN ↗",

    "games.desc": "Projekte, Quellcode und spielbare Demos nach Plattform geordnet. Der GitHub-Katalog wird automatisch aus DATA/projects.json aktualisiert.",
    "web.desc": "Frontend-, Backend- und Full-Stack-Projekte, die automatisch aus DATA/web-projects.json geladen werden.",
    "games.loaded": "{count} PROJEKTE VON GITHUB GELADEN",
    "web.loaded": "{count} WEBPROJEKTE GELADEN",
    "catalog.empty": "KEINE PROJEKTE DEFINIERT",
    "catalog.error": "FEHLER BEIM LADEN DES KATALOGS",
    "catalog.connect": "VERBINDUNG NICHT MÖGLICH",
    "catalog.check": "DATEI PRÜFEN",
    "action.project": "PROJEKT ANSEHEN",
    "action.codepc": "PC-CODE",
    "action.codeweb": "WEB-CODE",
    "action.readme": "README ANSEHEN",
    "action.demo": "DEMO ANSEHEN",
    "action.closegame": "SPIEL SCHLIESSEN",
    "action.closeproject": "PROJEKT SCHLIESSEN",
    "action.fullscreen": "VOLLBILD",
    "action.exitfullscreen": "VOLLBILD BEENDEN",
    "action.close": "SCHLIESSEN",
    "cover.pending": "COVER AUSSTEHEND",
    "project.untitled": "Projekt ohne Titel",
    "engine.missing": "Engine nicht angegeben",
    "date.missing": "DATUM NICHT ANGEGEBEN",
    "v10.ui": "Neue In-Game-Oberfläche / HUD",
    "v10.colliders": "Collider-Korrekturen",
    "v10.save": "Speichern & Laden + Fortsetzen",
    "v10.name": "Auswahl des Spielernamens",
    "v10.pause": "Pause, Optionen & Steuerung",
    "v10.credits": "Credits & UI-Verbesserungen",
    "v10.polish": "Allgemeiner Feinschliff & Fehlerbehebungen",
    "v10.windows": "Windows-Anwendung",
    "v10.html": "HTML5- / Pygbag-Version",
    "v10.itch": "Browser-Unterstützung auf itch.io",
    "code.archive": "ARCHIV // PROJEKTDATENBANK",
    "code.games": "SPIELEENTWICKLUNG // LIVE-DATENBANK",
    "code.web": "WEBENTWICKLUNG // LIVE-DATENBANK",
    "code.visual": "3D & VISUALS // ARTSTATION-FEED",
    "code.profile": "PERSONALAKTE // PROFIL & CV",
    "code.partners": "PARTNER // AFFILIATE-PROGRAMME",
    "code.contact": "FUNK // OFFENER KANAL",
    "hero.freehelp": "ziehen zum Drehen · Mausrad zum Zoomen",
    "hero.screenhelp": "Mausrad zum Wechseln des Bereichs",
    "profile.focus": "FOKUS",
    "profile.game": "SPIELEENTWICKLUNG",
    "profile.web3d": "WEB / 3D",
    "profile.madrid": "MADRID, SPANIEN",
    "collab.status": "KOOPERATION + AFFILIATE",
    "collab.affiliate": "AFFILIATE",
    "collab.affid": "AFFILIATE-ID",
    "art.loaded": "{count} PROJEKTE VON ARTSTATION GELADEN",
    "art.empty": "KEINE PROJEKTE AUF ARTSTATION VERÖFFENTLICHT",
    "art.emptydesc": "Im öffentlichen Feed wurden keine Projekte gefunden.",
    "art.error": "FEHLER BEIM LADEN VON ARTSTATION",
    "art.errordesc": "Prüfe die Verbindung oder öffne das Profil direkt.",
    "page.title": "NachoSLKN | 3D-Portfolio",
    "page.description": "Interaktives Portfolio von NachoSLKN: Webentwicklung, Videospiele, 3D, Projekte und Kontakt."
  }
};

const PROJECT_TRANSLATIONS = {
  games: {
  "nascor-vr-metro": {
    "en": {
      "status": "Playable demo",
      "description": "Step into the cab, answer the phone and enter the code. Drive the metro in your browser with the XR simulator. No headset required."
    },
    "de": {
      "status": "Spielbare Demo",
      "description": "Steig in den Führerstand, nimm den Anruf an und gib den Code ein. Fahre die U-Bahn mit dem XR-Simulator im Browser. Keine VR-Brille erforderlich."
    }
  },
  "horror-escape-room-vr": {
    "en": {
      "status": "Completed · 2023–2026",
      "description": "A psychological horror escape room with hands-on VR interactions, spatial audio and puzzles. Explore the house, inspect your surroundings and find a way out."
    },
    "de": {
      "status": "Abgeschlossen · 2023–2026",
      "description": "Ein Psychohorror-Escape-Room mit physischen VR-Interaktionen, Raumklang und Rätseln. Erkunde das Haus, untersuche die Umgebung und finde den Ausgang."
    }
  },
  "hitman": {
    "en": {
      "status": "In development",
      "description": "Third-person stealth demo inspired by Hitman."
    },
    "de": {
      "status": "In Entwicklung",
      "description": "Third-Person-Stealth-Demo, inspiriert von Hitman."
    }
  },
  "pydew": {
    "en": {
      "status": "Published demo",
      "description": "Farming game developed with Python and Pygame, available for Windows and browser."
    },
    "de": {
      "status": "Veröffentlichte Demo",
      "description": "Mit Python und Pygame entwickeltes Farmspiel, verfügbar für Windows und im Browser."
    }
  },
  "inspector-ags": {
    "en": {
      "status": "Project",
      "description": "Graphic adventure developed with Adventure Game Studio."
    },
    "de": {
      "status": "Projekt",
      "description": "Mit Adventure Game Studio entwickeltes Grafikadventure."
    }
  },
  "godette": {
    "en": {
      "status": "Project",
      "description": "Video game project developed with Godot."
    },
    "de": {
      "status": "Projekt",
      "description": "Mit Godot entwickeltes Videospielprojekt."
    }
  },
  "elden-ring": {
    "en": {
      "status": "Project",
      "description": "Action and combat prototype developed with Unity."
    },
    "de": {
      "status": "Projekt",
      "description": "Mit Unity entwickelter Action- und Kampfprototyp."
    }
  },
  "quijote": {
    "en": {
      "status": "In development",
      "description": "Isometric ARPG inspired by Don Quixote, with Diablo-style combat and exploration."
    },
    "de": {
      "status": "In Entwicklung",
      "description": "Isometrisches ARPG, inspiriert von Don Quijote, mit Kämpfen und Erkundung im Diablo-Stil."
    }
  },
  "iron-giant": {
    "en": {
      "title": "The Iron Giant",
      "status": "In development",
      "description": "3D Iron Giant demo featuring locomotion, flight and interactive systems."
    },
    "de": {
      "title": "Der Gigant aus dem All",
      "status": "In Entwicklung",
      "description": "3D-Demo des Eisernen Giganten mit Fortbewegung, Flug und interaktiven Systemen."
    }
  }
},
  web: {
  "portfolio-interactivo-threejs": {
    "en": {
      "title": "Interactive ThreeJS Portfolio",
      "status": "Completed",
      "description": "Interactive portfolio developed with Three.js, presenting content and projects through a 3D experience that runs directly in the browser."
    },
    "de": {
      "title": "Interaktives ThreeJS-Portfolio",
      "status": "Abgeschlossen",
      "description": "Mit Three.js entwickeltes interaktives Portfolio, das Inhalte und Projekte als direkt im Browser ausführbare 3D-Erfahrung präsentiert."
    }
  },
  "gameboy-react": {
    "en": {
      "status": "In development",
      "description": "Game Boy Advance interface built with React and Vite that integrates a game exported from Unity WebGL."
    },
    "de": {
      "status": "In Entwicklung",
      "description": "Mit React und Vite erstellte Game-Boy-Advance-Oberfläche, die ein aus Unity WebGL exportiertes Spiel integriert."
    }
  },
  "pokemon-react": {
    "en": {
      "title": "Pokémon React Project",
      "status": "Project",
      "description": "Frontend application developed with React and Vite based on the Pokémon universe."
    },
    "de": {
      "title": "Pokémon-React-Projekt",
      "status": "Projekt",
      "description": "Mit React und Vite entwickelte Frontend-Anwendung auf Basis des Pokémon-Universums."
    }
  },
  "javascript-quiz": {
    "en": {
      "status": "Project",
      "description": "Quiz application developed with React and Vite to practise logic, components and user interaction."
    },
    "de": {
      "status": "Projekt",
      "description": "Mit React und Vite entwickelte Quiz-Anwendung zum Üben von Logik, Komponenten und Benutzerinteraktion."
    }
  },
  "snake-js": {
    "en": {
      "status": "Project",
      "description": "Recreation of the classic Snake developed with web technologies and JavaScript."
    },
    "de": {
      "status": "Projekt",
      "description": "Neuinterpretation des klassischen Snake mit Webtechnologien und JavaScript."
    }
  },
  "cronometro-js": {
    "en": {
      "title": "JavaScript Stopwatch",
      "status": "Project",
      "description": "Interactive stopwatch developed with HTML, CSS and JavaScript, accompanied by screenshots of the result."
    },
    "de": {
      "title": "JavaScript-Stoppuhr",
      "status": "Projekt",
      "description": "Interaktive Stoppuhr mit HTML, CSS und JavaScript, ergänzt durch Screenshots des Ergebnisses."
    }
  },
  "boxchampy-figma": {
    "en": {
      "status": "Design",
      "description": "Interface design project created in Figma with graphic assets and process screenshots."
    },
    "de": {
      "status": "Design",
      "description": "In Figma erstelltes Interface-Design-Projekt mit Grafiken und Screenshots des Arbeitsprozesses."
    }
  },
  "flask-musica": {
    "en": {
      "title": "Music Project",
      "status": "Project",
      "description": "Music web application developed with Flask and organised using templates, static resources, images and Docker deployment."
    },
    "de": {
      "title": "Musikprojekt",
      "status": "Projekt",
      "description": "Mit Flask entwickelte Musik-Webanwendung mit Templates, statischen Ressourcen, Bildern und Docker-Deployment."
    }
  },
  "santander-jpa": {
    "en": {
      "title": "Santander Bank JPA",
      "status": "Project",
      "description": "Banking web application developed with Java, JPA and servlets, using an architecture organised around entities, DAOs and services."
    },
    "de": {
      "title": "Santander Bank JPA",
      "status": "Projekt",
      "description": "Banking-Webanwendung mit Java, JPA und Servlets sowie einer Architektur aus Entitäten, DAOs und Services."
    }
  },
  "ciclos-azarquiel": {
    "en": {
      "title": "Azarquiel Training Programmes",
      "status": "Project",
      "description": "Web application for managing and presenting vocational training programmes, developed with Java, JPA, servlets and web resources."
    },
    "de": {
      "title": "Azarquiel-Ausbildungsgänge",
      "status": "Projekt",
      "description": "Webanwendung zur Verwaltung und Präsentation von Ausbildungsgängen, entwickelt mit Java, JPA, Servlets und Webressourcen."
    }
  },
  "guestbook-docker": {
    "en": {
      "status": "Project",
      "description": "Containerised guestbook application using Docker with Redis for data persistence."
    },
    "de": {
      "status": "Projekt",
      "description": "Containerisierte Gästebuch-Anwendung mit Docker und Redis zur Datenpersistenz."
    }
  },
  "temperaturas-docker": {
    "en": {
      "title": "Docker Temperatures",
      "status": "Project",
      "description": "Containerised Flask application focused on processing or querying temperature data."
    },
    "de": {
      "title": "Docker-Temperaturen",
      "status": "Projekt",
      "description": "Containerisierte Flask-Anwendung zur Verarbeitung oder Abfrage von Temperaturdaten."
    }
  },
  "wordpress-docker": {
    "en": {
      "title": "WordPress with Docker",
      "status": "Project",
      "description": "WordPress environment deployed with Docker containers, including configuration and result screenshots."
    },
    "de": {
      "title": "WordPress mit Docker",
      "status": "Projekt",
      "description": "Mit Docker-Containern bereitgestellte WordPress-Umgebung inklusive Konfiguration und Screenshots."
    }
  },
  "apache-tomcat-nginx": {
    "en": {
      "status": "Project",
      "description": "Infrastructure and web-server practice combining Apache, Tomcat and Nginx."
    },
    "de": {
      "status": "Projekt",
      "description": "Praxisprojekt zu Infrastruktur und Webservern mit Apache, Tomcat und Nginx."
    }
  },
  "mvc-servlets": {
    "en": {
      "title": "MVC Practices with Servlets",
      "status": "Exercises",
      "description": "Collection of Java Servlet exercises applying the MVC pattern to web applications."
    },
    "de": {
      "title": "MVC-Übungen mit Servlets",
      "status": "Übungen",
      "description": "Sammlung von Java-Servlet-Übungen zur Anwendung des MVC-Musters in Webanwendungen."
    }
  },
  "guitarla-typescript": {
    "en": {
      "status": "Project",
      "description": "Guitar shop developed with React and TypeScript, featuring an interactive catalogue and complete shopping-cart management."
    },
    "de": {
      "status": "Projekt",
      "description": "Mit React und TypeScript entwickelter Gitarrenshop mit interaktivem Katalog und vollständiger Warenkorbverwaltung."
    }
  },
  "cocktail-react-typescript": {
    "en": {
      "status": "Project",
      "description": "Cocktail recipe finder developed with React and TypeScript, featuring API consumption, navigation, favourites, global state management and data validation."
    },
    "de": {
      "status": "Projekt",
      "description": "Mit React und TypeScript entwickelte Cocktailsuche mit API-Anbindung, Navigation, Favoriten, globalem State-Management und Datenvalidierung."
    }
  }
},
  artstation: {
  "Grease Pencil #1 - Bakery": {
    "es": "Entorno de panadería estilizado creado en Blender con Grease Pencil.",
    "de": "Stilisierte Bäckerei-Umgebung, erstellt in Blender mit Grease Pencil."
  },
  "IRON GIANT": {
    "en": "Work in progress. Course reference available on ArtStation.",
    "es": "En proceso. Referencia del curso disponible en ArtStation.",
    "de": "In Arbeit. Kursreferenz auf ArtStation verfügbar."
  },
  "Skull King in 3DS MAX": {
    "en": "Created in 3ds Max.",
    "es": "Creado en 3ds Max.",
    "de": "Erstellt in 3ds Max."
  },
  "Lava Planet": {
    "en": "Made in Blender.",
    "es": "Realizado en Blender.",
    "de": "Erstellt in Blender."
  },
  "Rubik's Cube": {
    "en": "Rubik's Cube created in Blender.",
    "es": "Cubo de Rubik creado en Blender.",
    "de": "Rubik-Würfel, erstellt in Blender."
  },
  "Kirby - カービィ 💕⭐️": {
    "en": "Kirby created in Blender.",
    "es": "Kirby creado en Blender.",
    "de": "Kirby, erstellt in Blender."
  },
  "BOSS ROOM - DARK SOULS": {
    "en": "Dark Souls boss room created in Blender.",
    "es": "Sala de jefe de Dark Souls creada en Blender.",
    "de": "Dark-Souls-Bossraum, erstellt in Blender."
  },
  "HELLO KITTY": {
    "en": "NachoSLKN 3D artwork.",
    "es": "Trabajo 3D de NachoSLKN.",
    "de": "3D-Arbeit von NachoSLKN."
  },
  "DARK SIGN - DARK SOULS": {
    "en": "NachoSLKN 3D artwork.",
    "es": "Trabajo 3D de NachoSLKN.",
    "de": "3D-Arbeit von NachoSLKN."
  }
}
};

function localizedProjectValue(kind, project, field, fallback = "") {
  if (currentUiLanguage === "es") return project?.[field] || fallback;
  const key = kind === "artstation" ? project?.title : project?.id;
  const translated = PROJECT_TRANSLATIONS[kind]?.[key]?.[currentUiLanguage];
  if (kind === "artstation") return translated || project?.[field] || fallback;
  return translated?.[field] || project?.[field] || fallback;
}

function formatUiText(key, values = {}, fallback = "") {
  let value = uiText(key, fallback);
  Object.entries(values).forEach(([name, replacement]) => {
    value = value.replaceAll(`{${name}}`, String(replacement));
  });
  return value;
}

const UI_TRANSLATIONS = {
  "en": {
    "nav.home": "Home",
    "nav.games": "Games",
    "nav.web": "Web",
    "nav.cv": "CV",
    "nav.collab": "Collaborations",
    "nav.contact": "Contact",
    "hero.loading": "Loading NachoSLKN.com...",
    "hero.version": "3D PORTFOLIO · VERSION 1",
    "hero.focus": "FOCUS SCREEN",
    "hero.reset": "RESET VIEW",
    "hero.open": "OPEN SCREEN",
    "hero.portfolio": "VIEW PORTFOLIO ↓",
    "hero.free": "FREE MODE:",
    "hero.freehelp": "drag to rotate · wheel to zoom",
    "hero.screen": "SCREEN MODE:",
    "hero.screenhelp": "wheel to change section",
    "hero.explore": "EXPLORE PORTFOLIO ↓",
    "featured.title": "Featured projects",
    "featured.desc": "Prototypes, video games and interactive experiences developed with different technologies.",
    "pyd.v01.desc": "Farming game prototype inspired by Stardew Valley, developed with Python and Pygame.",
    "pyd.tree": "Tree chopping",
    "pyd.apple": "Apple picking",
    "pyd.plant": "Planting and watering",
    "pyd.harvest": "Harvesting",
    "pyd.trade": "Merchant trading",
    "pyd.day": "Day / night cycle",
    "pyd.sleep": "Sleep & recovery",
    "pyd.weather": "Weather system",
    "action.github": "VIEW ON GITHUB",
    "action.gameplay": "WATCH GAMEPLAY",
    "pyd.v10.desc": "Version 1.0 with new interfaces and systems, gameplay fixes, and full release for Windows and browser.",
    "action.improvements": "VIEW IMPROVEMENTS",
    "hitman.desc": "Third-person stealth project developed with Unity, focused on infiltration, exploration and gameplay systems.",
    "action.development": "VIEW DEVELOPMENT",
    "games.title": "Game development",
    "games.source": "Projects and code",
    "action.repo": "OPEN REPOSITORY",
    "status.github": "CONNECTING TO GITHUB…",
    "playable.title": "Playable demos",
    "action.itch": "VISIT ITCH.IO",
    "playable.desc": "Playable builds published for browser and Windows.",
    "playable.pydew.desc": "Playable version of PyDew Valley. Run it directly in the browser or access the Windows version.",
    "spellbound.desc": "Deck-building card battler developed with Unity and C#.",
    "shadergraph.desc": "Collection of procedural shaders and dynamic visual effects created with Unity Shader Graph.",
    "nascorMetro.desc": "Step into the metro cab, answer the phone and enter the code. Control the train with the throttle and brake using your keyboard and mouse.",
    "horrorEscapeRoom.desc": "Horror escape room built for VR. Explore the house, solve puzzles and play in the browser with the keyboard and mouse XR simulator.",
    "action.play": "PLAY ONLINE",
    "action.downloadwin": "DOWNLOAD WINDOWS",
    "action.viewitch": "VIEW ON ITCH.IO",
    "vr.count": "PLAYABLE_002 · 5 EXPERIENCES",
    "vr.desc": "Collection of five virtual reality experiences developed with Unity and Google VR. Select an experience to run it directly in the browser.",
    "vr.locomotion": "LOCOMOTION",
    "vr.realestate": "REAL ESTATE",
    "vr.gallery": "ART GALLERY",
    "vr.space": "SPACE WALK",
    "web.title": "Web development",
    "web.source": "Web projects",
    "status.web": "CONNECTING TO WEB CATALOGUE…",
    "visual.title": "3D & multimedia",
    "visual.desc": "Projects published on ArtStation. The catalogue is automatically updated from NachoSLKN’s public profile.",
    "action.artstation": "VISIT ARTSTATION",
    "status.artstation": "CONNECTING TO ARTSTATION…",
    "profile.title": "About me & résumé",
    "profile.desc": "Multidisciplinary profile focused on game development, web development and 3D creation. You can view or download the résumé in English, Spanish and German.",
    "profile.lead": "I am Ignacio Liñán Vicente, Game Developer, Web Developer and 3D Artist.",
    "profile.study": "I am currently studying a Bachelor’s Degree in Video Game Design and Development. My background combines programming, web applications, virtual reality, 3D modelling and the creation of interactive experiences.",
    "profile.work": "I have worked as a web developer and 3D artist, and I also have professional experience in international environments.",
    "profile.viewcv": "VIEW RÉSUMÉ ↓",
    "profile.secondary": "SECONDARY",
    "profile.location": "LOCATION",
    "profile.languages": "LANGUAGES",
    "collab.title": "Collaborations & Affiliations",
    "collab.desc": "Platforms and tools I collaborate with or participate in through affiliate programmes.",
    "quick.desc": "AI-assisted creation tool focused on motion, video, avatars and Motion Capture. Active collaboration with promotional access for content creation.",
    "quick.referral": "REFERRAL CODE",
    "quick.benefit": "BENEFIT FOR NEW USERS",
    "quick.coins": "+20 V Coins when signing up through my link",
    "action.quick": "VISIT QUICKMAGIC",
    "instant.desc": "Instant Gaming affiliate programme for video games and digital products. Purchases made through my link can directly support my content and projects.",
    "instant.program": "AFFILIATE PROGRAMME",
    "instant.commission": "3% commission on sales made through my link",
    "action.instant": "VISIT INSTANT GAMING",
    "contact.title": "Contact",
    "contact.desc": "You can find my projects, videos and work on these platforms.",
    "footer.back": "BACK TO PIP-BOY ↑"
  },
  "es": {
    "nav.home": "Inicio",
    "nav.games": "Videojuegos",
    "nav.web": "Web",
    "nav.cv": "CV",
    "nav.collab": "Colaboraciones",
    "nav.contact": "Contacto",
    "hero.loading": "Cargando NachoSLKN.com...",
    "hero.version": "PORTFOLIO 3D · VERSIÓN 1",
    "hero.focus": "FIJAR PANTALLA",
    "hero.reset": "REINICIAR VISTA",
    "hero.open": "ABRIR PANTALLA",
    "hero.portfolio": "VER PORTFOLIO ↓",
    "hero.free": "MODO LIBRE:",
    "hero.freehelp": "arrastra para rotar · rueda para zoom",
    "hero.screen": "MODO PANTALLA:",
    "hero.screenhelp": "rueda para cambiar de sección",
    "hero.explore": "EXPLORAR PORTFOLIO ↓",
    "featured.title": "Proyectos destacados",
    "featured.desc": "Prototipos, videojuegos y experiencias interactivas desarrolladas con distintas tecnologías.",
    "pyd.v01.desc": "Prototipo de juego de granja inspirado en Stardew Valley, desarrollado con Python y Pygame.",
    "pyd.tree": "Tala de árboles",
    "pyd.apple": "Recolección de manzanas",
    "pyd.plant": "Plantación y riego",
    "pyd.harvest": "Cosecha",
    "pyd.trade": "Comercio con mercader",
    "pyd.day": "Ciclo día / noche",
    "pyd.sleep": "Sueño y recuperación",
    "pyd.weather": "Sistema meteorológico",
    "action.github": "VER EN GITHUB",
    "action.gameplay": "VER GAMEPLAY",
    "pyd.v10.desc": "Versión 1.0 con nuevas interfaces y sistemas, correcciones de gameplay y publicación completa para Windows y navegador.",
    "action.improvements": "VER MEJORAS",
    "hitman.desc": "Proyecto de sigilo en tercera persona desarrollado con Unity, centrado en infiltración, exploración y sistemas de gameplay.",
    "action.development": "VER DESARROLLO",
    "games.title": "Desarrollo de videojuegos",
    "games.source": "Proyectos y código",
    "action.repo": "ABRIR REPOSITORIO",
    "status.github": "CONECTANDO CON GITHUB…",
    "playable.title": "Demos jugables",
    "action.itch": "VISITAR ITCH.IO",
    "playable.desc": "Builds jugables publicadas para navegador y Windows.",
    "playable.pydew.desc": "Versión jugable de PyDew Valley. Puedes ejecutarla directamente en el navegador o acceder a la versión para Windows.",
    "spellbound.desc": "Card battler de construcción de mazos desarrollado con Unity y C#.",
    "shadergraph.desc": "Colección de shaders procedurales y efectos visuales dinámicos creados con Unity Shader Graph.",
    "nascorMetro.desc": "Entra en la cabina del metro, atiende la llamada e introduce la clave. Maneja la palanca y el freno con el teclado y el ratón.",
    "horrorEscapeRoom.desc": "Escape room de terror creado para VR. Explora la casa, resuelve puzles y juega en el navegador con el simulador XR de teclado y ratón.",
    "action.play": "JUGAR ONLINE",
    "action.downloadwin": "DESCARGAR WINDOWS",
    "action.viewitch": "VER EN ITCH.IO",
    "vr.count": "PLAYABLE_002 · 5 EXPERIENCIAS",
    "vr.desc": "Colección de cinco experiencias de realidad virtual desarrolladas con Unity y Google VR. Selecciona una experiencia para ejecutarla directamente en el navegador.",
    "vr.locomotion": "LOCOMOCIÓN",
    "vr.realestate": "INMOBILIARIA",
    "vr.gallery": "GALERÍA DE ARTE",
    "vr.space": "PASEO ESPACIAL",
    "web.title": "Desarrollo web",
    "web.source": "Proyectos web",
    "status.web": "CONECTANDO CON EL CATÁLOGO WEB…",
    "visual.title": "3D y multimedia",
    "visual.desc": "Proyectos publicados en ArtStation. El catálogo se actualiza automáticamente desde el perfil público de NachoSLKN.",
    "action.artstation": "VISITAR ARTSTATION",
    "status.artstation": "CONECTANDO CON ARTSTATION…",
    "profile.title": "Sobre mí y currículum",
    "profile.desc": "Perfil multidisciplinar orientado al desarrollo de videojuegos, desarrollo web y creación 3D. Puedes consultar o descargar el currículum en español, inglés y alemán.",
    "profile.lead": "Soy Ignacio Liñán Vicente, Game Developer, Web Developer y 3D Artist.",
    "profile.study": "Actualmente curso el Grado en Diseño y Desarrollo de Videojuegos. Mi formación combina programación, aplicaciones web, realidad virtual, modelado 3D y creación de experiencias interactivas.",
    "profile.work": "He trabajado como desarrollador web y modelador 3D, además de contar con experiencia profesional en entornos internacionales.",
    "profile.viewcv": "VER CURRÍCULUM ↓",
    "profile.secondary": "SECUNDARIO",
    "profile.location": "UBICACIÓN",
    "profile.languages": "IDIOMAS",
    "collab.title": "Colaboraciones & Afiliaciones",
    "collab.desc": "Plataformas y herramientas con las que colaboro o participo mediante programas de afiliación.",
    "quick.desc": "Herramienta de creación asistida por IA orientada a movimiento, vídeo, avatares y Motion Capture. Colaboración activa con acceso promocional para creación de contenido.",
    "quick.referral": "CÓDIGO DE REFERIDO",
    "quick.benefit": "VENTAJA PARA NUEVOS USUARIOS",
    "quick.coins": "+20 V Coins al registrarse mediante mi enlace",
    "action.quick": "VISITAR QUICKMAGIC",
    "instant.desc": "Programa de afiliación de Instant Gaming para videojuegos y productos digitales. Las compras realizadas mediante mi enlace pueden apoyar directamente mi contenido y mis proyectos.",
    "instant.program": "PROGRAMA DE AFILIACIÓN",
    "instant.commission": "3% de comisión sobre las ventas realizadas mediante mi enlace",
    "action.instant": "VISITAR INSTANT GAMING",
    "contact.title": "Contacto",
    "contact.desc": "Puedes encontrar mis proyectos, vídeos y trabajos en estas plataformas.",
    "footer.back": "VOLVER AL PIP-BOY ↑"
  },
  "de": {
    "nav.home": "Start",
    "nav.games": "Spiele",
    "nav.web": "Web",
    "nav.cv": "CV",
    "nav.collab": "Kooperationen",
    "nav.contact": "Kontakt",
    "hero.loading": "NachoSLKN.com wird geladen...",
    "hero.version": "3D-PORTFOLIO · VERSION 1",
    "hero.focus": "BILDSCHIRM FIXIEREN",
    "hero.reset": "ANSICHT ZURÜCKSETZEN",
    "hero.open": "BILDSCHIRM ÖFFNEN",
    "hero.portfolio": "PORTFOLIO ANSEHEN ↓",
    "hero.free": "FREIER MODUS:",
    "hero.freehelp": "ziehen zum Drehen · Mausrad zum Zoomen",
    "hero.screen": "BILDSCHIRMMODUS:",
    "hero.screenhelp": "Mausrad zum Wechseln des Bereichs",
    "hero.explore": "PORTFOLIO ENTDECKEN ↓",
    "featured.title": "Ausgewählte Projekte",
    "featured.desc": "Prototypen, Videospiele und interaktive Erlebnisse, die mit verschiedenen Technologien entwickelt wurden.",
    "pyd.v01.desc": "Farmspiel-Prototyp, inspiriert von Stardew Valley und mit Python und Pygame entwickelt.",
    "pyd.tree": "Bäume fällen",
    "pyd.apple": "Äpfel sammeln",
    "pyd.plant": "Pflanzen und Bewässern",
    "pyd.harvest": "Ernten",
    "pyd.trade": "Handel mit Händlern",
    "pyd.day": "Tag-/Nacht-Zyklus",
    "pyd.sleep": "Schlaf und Erholung",
    "pyd.weather": "Wettersystem",
    "action.github": "AUF GITHUB ANSEHEN",
    "action.gameplay": "GAMEPLAY ANSEHEN",
    "pyd.v10.desc": "Version 1.0 mit neuen Benutzeroberflächen und Systemen, Gameplay-Korrekturen sowie vollständiger Veröffentlichung für Windows und Browser.",
    "action.improvements": "VERBESSERUNGEN ANSEHEN",
    "hitman.desc": "Third-Person-Stealth-Projekt, entwickelt mit Unity und fokussiert auf Infiltration, Erkundung und Gameplay-Systeme.",
    "action.development": "ENTWICKLUNG ANSEHEN",
    "games.title": "Spieleentwicklung",
    "games.source": "Projekte und Code",
    "action.repo": "REPOSITORY ÖFFNEN",
    "status.github": "VERBINDUNG ZU GITHUB…",
    "playable.title": "Spielbare Demos",
    "action.itch": "ITCH.IO BESUCHEN",
    "playable.desc": "Spielbare Builds für Browser und Windows.",
    "playable.pydew.desc": "Spielbare Version von PyDew Valley. Direkt im Browser starten oder die Windows-Version öffnen.",
    "spellbound.desc": "Deckbuilding-Kartenkampfspiel, entwickelt mit Unity und C#.",
    "shadergraph.desc": "Sammlung prozeduraler Shader und dynamischer visueller Effekte, erstellt mit Unity Shader Graph.",
    "nascorMetro.desc": "Steig in den Führerstand der U-Bahn, nimm den Anruf an und gib den Code ein. Bediene Fahrhebel und Bremse mit Tastatur und Maus.",
    "action.play": "ONLINE SPIELEN",
    "action.downloadwin": "WINDOWS HERUNTERLADEN",
    "action.viewitch": "AUF ITCH.IO ANSEHEN",
    "vr.count": "PLAYABLE_002 · 5 ERLEBNISSE",
    "vr.desc": "Sammlung von fünf Virtual-Reality-Erlebnissen, entwickelt mit Unity und Google VR. Wähle ein Erlebnis aus, um es direkt im Browser zu starten.",
    "vr.locomotion": "FORTBEWEGUNG",
    "vr.realestate": "IMMOBILIEN",
    "vr.gallery": "KUNSTGALERIE",
    "vr.space": "WELTRAUMSPAZIERGANG",
    "web.title": "Webentwicklung",
    "web.source": "Webprojekte",
    "status.web": "VERBINDUNG ZUM WEB-KATALOG…",
    "visual.title": "3D & Multimedia",
    "visual.desc": "Auf ArtStation veröffentlichte Projekte. Der Katalog wird automatisch über das öffentliche Profil von NachoSLKN aktualisiert.",
    "action.artstation": "ARTSTATION BESUCHEN",
    "status.artstation": "VERBINDUNG ZU ARTSTATION…",
    "profile.title": "Über mich & Lebenslauf",
    "profile.desc": "Multidisziplinäres Profil mit Schwerpunkt auf Spieleentwicklung, Webentwicklung und 3D-Erstellung. Der Lebenslauf ist auf Englisch, Spanisch und Deutsch verfügbar.",
    "profile.lead": "Ich bin Ignacio Liñán Vicente, Game Developer, Web Developer und 3D Artist.",
    "profile.study": "Derzeit studiere ich im Bachelorstudiengang Game Design und Entwicklung. Meine Ausbildung verbindet Programmierung, Webanwendungen, Virtual Reality, 3D-Modellierung und die Entwicklung interaktiver Erlebnisse.",
    "profile.work": "Ich habe als Webentwickler und 3D-Künstler gearbeitet und verfüge außerdem über Berufserfahrung in internationalen Arbeitsumgebungen.",
    "profile.viewcv": "LEBENSLAUF ANSEHEN ↓",
    "profile.secondary": "WEITERE BEREICHE",
    "profile.location": "STANDORT",
    "profile.languages": "SPRACHEN",
    "collab.title": "Kooperationen & Affiliate-Programme",
    "collab.desc": "Plattformen und Tools, mit denen ich zusammenarbeite oder an deren Affiliate-Programmen ich teilnehme.",
    "quick.desc": "KI-gestütztes Kreativtool für Bewegung, Video, Avatare und Motion Capture. Aktive Kooperation mit Promotion-Zugang für die Content-Erstellung.",
    "quick.referral": "EMPFEHLUNGSCODE",
    "quick.benefit": "VORTEIL FÜR NEUE NUTZER",
    "quick.coins": "+20 V Coins bei Registrierung über meinen Link",
    "action.quick": "QUICKMAGIC BESUCHEN",
    "instant.desc": "Affiliate-Programm von Instant Gaming für Videospiele und digitale Produkte. Käufe über meinen Link können meine Inhalte und Projekte direkt unterstützen.",
    "instant.program": "AFFILIATE-PROGRAMM",
    "instant.commission": "3 % Provision auf Verkäufe über meinen Link",
    "action.instant": "INSTANT GAMING BESUCHEN",
    "contact.title": "Kontakt",
    "contact.desc": "Meine Projekte, Videos und Arbeiten findest du auf diesen Plattformen.",
    "footer.back": "ZURÜCK ZUM PIP-BOY ↑"
  }
};

let currentUiLanguage = localStorage.getItem("nachoslkn-language") || "en";
if (!UI_TRANSLATIONS[currentUiLanguage]) currentUiLanguage = "en";

function uiText(key, fallback = "") {
  return EXTRA_UI_TRANSLATIONS[currentUiLanguage]?.[key]
    || UI_TRANSLATIONS[currentUiLanguage]?.[key]
    || EXTRA_UI_TRANSLATIONS.en?.[key]
    || UI_TRANSLATIONS.en?.[key]
    || fallback;
}

function applyStaticTranslations() {
  document.documentElement.lang = currentUiLanguage;
  document.title = uiText("page.title", "NachoSLKN | 3D Portfolio");
  const descriptionMeta = document.querySelector('meta[name="description"]');
  if (descriptionMeta) descriptionMeta.content = uiText("page.description");

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    const value = uiText(key);
    if (value) element.textContent = value;
  });

  document.querySelectorAll(".language-option").forEach((button) => {
    const active = button.dataset.language === currentUiLanguage;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  // Header/mobile accessibility labels.
  const navToggleButton = document.getElementById("nav-toggle");
  if (navToggleButton) {
    navToggleButton.setAttribute(
      "aria-label",
      currentUiLanguage === "es" ? "Abrir menú" : currentUiLanguage === "de" ? "Menü öffnen" : "Open menu"
    );
  }

  // Keep the dynamic catalogue status language-aware after changing language.
  const githubStatus = document.getElementById("github-games-status");
  if (githubStatus && githubStatus.textContent.includes("GITHUB")) githubStatus.textContent = uiText("status.github");
  const webStatus = document.getElementById("github-web-status");
  if (webStatus && /CATÁLOGO|CATALOGUE|KATALOG/i.test(webStatus.textContent)) webStatus.textContent = uiText("status.web");
  const artStatus = document.getElementById("artstation-status");
  if (artStatus && /ARTSTATION/i.test(artStatus.textContent)) artStatus.textContent = uiText("status.artstation");

  // Re-render dynamic catalogues so project data and generated controls
  // immediately follow the selected language.
  if (githubGames.length) renderGithubGamesPage();
  if (githubWebProjects.length) renderGithubWebPage();
  if (artstationProjects.length) renderArtstationPage();

  if (githubGames.length && githubStatus?.classList.contains("loaded")) {
    githubStatus.textContent = formatUiText("games.loaded", { count: githubGames.length });
  }
  if (githubWebProjects.length && webStatus?.classList.contains("loaded")) {
    webStatus.textContent = formatUiText("web.loaded", { count: githubWebProjects.length });
  }
  if (artstationProjects.length && artStatus?.classList.contains("loaded")) {
    artStatus.textContent = formatUiText("art.loaded", { count: artstationProjects.length });
  }

  // Pip-Boy screen labels that are not project data.
  applyPipBoyLanguage();

  if (typeof drawScreen === "function") drawScreen();
}

const PIPBOY_LANGUAGE_DATA = {
  en: [
    { kicker: "USER PROFILE", title: "NACHOSLKN", subtitle: "VIDEOGAMES · WEB DEV · 3D", lines: ["Ignacio Liñán Vicente", "Development · technology · 3D creation", "Madrid, Spain"] },
    { kicker: "WEB DEVELOPMENT", title: "WEB DEVELOPMENT", subtitle: "FRONTEND · BACKEND · DATABASES" },
    { kicker: "GAME DEVELOPMENT", title: "VIDEOGAMES", subtitle: "GAMEPLAY · SYSTEMS · IMMERSIVE" },
    { kicker: "3D & VISUALS", title: "3D / VISUALS", subtitle: "MODELING · ASSETS · RENDER", noteLines: ["Basic editing · Krita / Photoshop", "Presentation · Modeling · Assets"] },
    { kicker: "PERSONNEL FILE", title: "RÉSUMÉ", subtitle: "VIDEOGAMES · WEB DEV · 3D", lines: ["Español · English · Deutsch", "Videogames · Web Dev · 3D", "Full résumé available below the Pip-Boy"] },
    { kicker: "PARTNERS & AFFILIATES", title: "COLLABORATIONS", subtitle: "QUICKMAGIC · INSTANT GAMING", lines: ["QuickMagic · Code: NachoSLKN", "Instant Gaming · Affiliate: Nacho-slkn", "QR and links below the Pip-Boy"] }
  ],
  es: [
    { kicker: "PERFIL DE USUARIO", title: "NACHOSLKN", subtitle: "VIDEOJUEGOS · WEB DEV · 3D", lines: ["Ignacio Liñán Vicente", "Desarrollo · tecnología · creación 3D", "Madrid, España"] },
    { kicker: "DESARROLLO WEB", title: "DESARROLLO WEB", subtitle: "FRONTEND · BACKEND · BASES DE DATOS" },
    { kicker: "DESARROLLO DE VIDEOJUEGOS", title: "VIDEOJUEGOS", subtitle: "GAMEPLAY · SISTEMAS · INMERSIVO" },
    { kicker: "3D Y VISUALES", title: "3D / VISUALES", subtitle: "MODELADO · ASSETS · RENDER", noteLines: ["Edición básica · Krita / Photoshop", "Presentación · Modelado · Assets"] },
    { kicker: "ARCHIVO PERSONAL", title: "CURRÍCULUM", subtitle: "VIDEOJUEGOS · WEB DEV · 3D", lines: ["Español · English · Deutsch", "Videojuegos · Web Dev · 3D", "CV completo disponible bajo el Pip-Boy"] },
    { kicker: "COLABORACIONES Y AFILIADOS", title: "COLABORACIONES", subtitle: "QUICKMAGIC · INSTANT GAMING", lines: ["QuickMagic · Código: NachoSLKN", "Instant Gaming · Affiliate: Nacho-slkn", "QR y enlaces bajo el Pip-Boy"] }
  ],
  de: [
    { kicker: "BENUTZERPROFIL", title: "NACHOSLKN", subtitle: "VIDEOSPIELE · WEB DEV · 3D", lines: ["Ignacio Liñán Vicente", "Entwicklung · Technologie · 3D-Erstellung", "Madrid, Spanien"] },
    { kicker: "WEBENTWICKLUNG", title: "WEBENTWICKLUNG", subtitle: "FRONTEND · BACKEND · DATENBANKEN" },
    { kicker: "SPIELEENTWICKLUNG", title: "VIDEOSPIELE", subtitle: "GAMEPLAY · SYSTEME · IMMERSIV" },
    { kicker: "3D & VISUALS", title: "3D / VISUALS", subtitle: "MODELLIERUNG · ASSETS · RENDER", noteLines: ["Grundlegende Bearbeitung · Krita / Photoshop", "Präsentation · Modellierung · Assets"] },
    { kicker: "PERSONALAKTE", title: "LEBENSLAUF", subtitle: "VIDEOSPIELE · WEB DEV · 3D", lines: ["Español · English · Deutsch", "Videospiele · Web Dev · 3D", "Vollständiger Lebenslauf unter dem Pip-Boy verfügbar"] },
    { kicker: "PARTNER & AFFILIATES", title: "KOOPERATIONEN", subtitle: "QUICKMAGIC · INSTANT GAMING", lines: ["QuickMagic · Code: NachoSLKN", "Instant Gaming · Affiliate: Nacho-slkn", "QR und Links unter dem Pip-Boy"] }
  ]
};

function applyPipBoyLanguage() {
  const languageData = PIPBOY_LANGUAGE_DATA[currentUiLanguage] || PIPBOY_LANGUAGE_DATA.en;
  if (!Array.isArray(sections)) return;
  languageData.forEach((translated, index) => {
    const target = sections[index];
    if (!target) return;
    if (translated.kicker) target.kicker = translated.kicker;
    if (translated.title) target.title = translated.title;
    if (translated.subtitle) target.subtitle = translated.subtitle;
    if (translated.lines) target.lines = [...translated.lines];
    if (translated.noteLines) target.noteLines = [...translated.noteLines];
  });
}

function setUiLanguage(language, persist = true) {
  if (!UI_TRANSLATIONS[language]) return;
  currentUiLanguage = language;
  if (persist) localStorage.setItem("nachoslkn-language", language);
  applyStaticTranslations();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest(".language-option");
  if (!button) return;
  setUiLanguage(button.dataset.language);
});

document.addEventListener("DOMContentLoaded", () => {
  setUiLanguage(currentUiLanguage, false);
});

const metroDialog = document.getElementById("metro-dialog");
const metroPreview = document.getElementById("metro-preview");
if (metroDialog && metroPreview) {
  const frame = metroDialog.querySelector("iframe");
  metroPreview.addEventListener("click", () => {
    frame.src = metroPreview.parentElement.querySelector(".play-link").href;
    metroDialog.showModal();
  });
  metroDialog.addEventListener("close", () => frame.removeAttribute("src"));
}
