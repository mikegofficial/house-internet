/* ==========================================================================
   Austin Residence — Whole-Home WiFi 7 RF Propagation & Cat6A Ethernet Engine
   Uses the exact pure-vector SVG sheets from house-floorplan (18.0 units = 1'-0")
   ========================================================================== */
(function () {
  "use strict";

  const PX_PER_FT = 18.0;

  // RF heatmap domain covering the entire 116-ft lot (ADU -> Carport -> Garage -> Main -> Pool -> Courtyard)
  const FIELD_BOX = { x: 120, y: 340, w: 2180, h: 900 };
  const GRID_W = 260;
  const GRID_H = 108;

  // Camera presets (in Master A2.0 SVG coordinates)
  const VIEW_ALL  = { x: 100,  y: 280, w: 2220, h: 980 };
  const VIEW_MAIN = { x: 1100, y: 340, w: 1200, h: 860 };
  const VIEW_ADU  = { x: 110,  y: 340, w: 1120, h: 720 };

  const offCanvas = document.createElement("canvas");
  offCanvas.width = GRID_W;
  offCanvas.height = GRID_H;
  const offCtx = offCanvas.getContext("2d");

  // ---- NETWORK HUB OPTIONS ----
  const HUBS = {
    mudroom: {
      id: "mudroom",
      name: "Mud Room Hub (Conditioned)",
      short: "MUD HUB",
      x: 1190, y: 560, floor: "first",
      note: "Conditioned 72°F indoor air (ideal for PoE switch, UPS & NAS longevity); dead-center of the 116-ft lot so every Cat6A run is under 85 ft, right next to the Garage/Carport trunk."
    },
    garage: {
      id: "garage",
      name: "Garage Shared Wall Hub",
      short: "GAR HUB",
      x: 1132, y: 560, floor: "first",
      note: "Same shared wall on the insulated Garage side — identical cable lengths and zero Mud Room cabinet space used. Keep NAS indoors at Office or Game Room 10GbE wall drop if garage exceeds ~90°F."
    },
    closet107: {
      id: "closet107",
      name: "Under-Stair Closet 107 (Nov 12 Conduit PDF)",
      short: "HUB 107",
      x: 2045, y: 825, floor: "first",
      note: "Original hub from Nov 12 Smurf-Tube PDF — conditioned, closest to North street ISP fiber entry & stair chase to 2F, but verify 2'-0\" × 6'-8\" sloped door clearance before committing."
    }
  };

  // ---- ACCESS POINTS (CALIBRATED TO FLOORPLAN — ALL IN 1" ENT SMURF TUBE) ----
  const AP_DEFS = [
    {
      id: "ap1", code: "AP-1", name: "1st Fl Living / Entry",
      short: "Living / Entry", floor: "first", outdoor: false, ent: '1" ENT',
      x: 1860, y: 710, model: "UniFi U7 Pro XG", price: 199,
      desc: "10' ceiling ring w/ 1\" ENT smurf tube at Living / Entry archway junction. Covers Living, Kitchen, Dining, Office & Reading Nook."
    },
    {
      id: "ap2", code: "AP-2", name: "2nd Fl Game Room",
      short: "Game Room (2F)", floor: "second", outdoor: false, ent: '1" ENT',
      x: 2035, y: 695, model: "UniFi U7 Pro XG", price: 199,
      desc: "9' ceiling ring w/ 1\" ENT to 2F Riser Box. Staggered ~19 ft north of AP-1; blankets Game Room dual desks, Bath 2 & Laundry."
    },
    {
      id: "ap3", code: "AP-3", name: "2nd Fl Primary Entry",
      short: "Primary (2F)", floor: "second", outdoor: false, ent: '1" ENT',
      x: 1455, y: 755, model: "UniFi U7 Pro XG", price: 199,
      desc: "Flat 9' ceiling ring w/ 1\" ENT near Door 209/207 (avoids angled vaulted ceiling). Blankets Primary Bed, Primary Closet & Bath 3."
    },
    {
      id: "ap4", code: "AP-4", name: "Patio & Pool Outdoor",
      short: "Pool / Patio (Ext)", floor: "first", outdoor: true, ent: '1" ENT',
      x: 1388, y: 922, aim: Math.PI * 0.36, model: "UniFi U7 Outdoor", price: 199,
      desc: "IPX6 directional/omni AP w/ 1\" ENT on Screened Patio east soffit — bypasses brick & Low-E glass to blanket Patio, Pool & Courtyard."
    },
    {
      id: "ap5", code: "AP-5", name: "ADU Living Ceiling",
      short: "ADU (Tom)", floor: "first", outdoor: false, ent: '1" ENT',
      x: 345, y: 735, model: "UniFi U7 Pro XG", price: 199,
      desc: "10' ceiling ring w/ 1\" ENT to ADU Hub 304 (fed via 1.5\" Sch 40 PVC across 13' carport). Full 6 GHz across 607 SF ADU."
    },
    {
      id: "ap6", code: "AP-6", name: "2-Car Garage (Pre-Wire)",
      short: "Garage (Opt)", floor: "first", outdoor: false, ent: '1" ENT',
      x: 945, y: 715, model: "UniFi U7 Pro (Optional)", price: 189,
      desc: "Pre-wired 1\" ENT ceiling ring behind a blank plate now; only buy AP hardware if EV charger / workbench need dedicated 6 GHz."
    }
  ];

  // ---- PRESET CONFIGURATIONS ----
  const CONFIGS = {
    unifi_rec: {
      id: "unifi_rec",
      name: "Recommended: 5-AP UniFi Wired (WiFi 7)",
      meta: "AP-1..5 wired Cat6A · 0% wireless backhaul · AP-6 pre-wired only",
      badge: "Wired Cat6A",
      isMesh: false,
      aps: { ap1: true, ap2: true, ap3: true, ap4: true, ap5: true, ap6: false },
      gatewayCost: 279, switchCost: 399, upsCost: 140
    },
    unifi_max: {
      id: "unifi_max",
      name: "Max Lot: 6-AP UniFi Wired (+Garage AP-6)",
      meta: "Activates Garage AP-6 for peak 6 GHz in garage, carport & driveway",
      badge: "Wired Cat6A",
      isMesh: false,
      aps: { ap1: true, ap2: true, ap3: true, ap4: true, ap5: true, ap6: true },
      gatewayCost: 279, switchCost: 399, upsCost: 140
    },
    unifi_min: {
      id: "unifi_min",
      name: "Minimal 3-AP Budget (No Primary / No Outdoor)",
      meta: "AP-1 + AP-2 + AP-5 only — shows brick/Low-E drop at Pool & Primary",
      badge: "Wired Cat6A",
      isMesh: false,
      aps: { ap1: true, ap2: true, ap3: false, ap4: false, ap5: true, ap6: false },
      gatewayCost: 199, switchCost: 279, upsCost: 120
    },
    nest_mesh: {
      id: "nest_mesh",
      name: "Baseline: Nest WiFi Pro 3-Node Wireless Mesh",
      meta: "Tabletop nodes w/ wireless backhaul — models 45% hop loss & overload risk",
      badge: "Wireless Mesh",
      isMesh: true,
      aps: { ap1: true, ap2: true, ap3: false, ap4: false, ap5: true, ap6: false },
      gatewayCost: 0, switchCost: 0, upsCost: 0
    }
  };

  // ---- WALL ETHERNET & SMURF-TUBE DROPS BY TIER ----
  const ETHERNET_DROPS = [
    // Tier 1: Workstations (1" ENT)
    { id: "OFF-NET1", tier: 1, floor: "first",  x: 2090, y: 540, qty: 2, ent: '1" ENT',   label: "Office Desk (×2)",    note: "1\" ENT wall drop + 1\" Slab PVC floor box (FB: DESK PWR+DATA)" },
    { id: "GAM-DSK1", tier: 1, floor: "second", x: 1990, y: 830, qty: 2, ent: '2× 1" ENT',label: "Game Dual Desk (×2)", note: "2× 1\" ENT drops along stair-wall built-in desks to 2F Riser Box" },
    // Tier 2: TVs & WiiM Audio (1.5" ENT at all TVs for fiber HDMI + Cat6A!)
    { id: "LIV-TV1",  tier: 2, floor: "first",  x: 1807, y: 558, qty: 2, ent: '1.5" ENT', label: "LIV-TV1 + WiiM (×2)", note: "1.5\" ENT smurf tube (offset stud bay + putty pad on Bath 1 wall)" },
    { id: "GAM-TV1",  tier: 2, floor: "second", x: 2066, y: 558, qty: 1, ent: '1.5" ENT', label: "GAM-TV1 (×1)",        note: "1.5\" ENT smurf tube (offset stud bay + putty pad on Bath 2 wall)" },
    { id: "PAT-TV1",  tier: 2, floor: "first",  x: 1185, y: 792, qty: 1, ent: '1.5" ENT', label: "PAT-TV1 (×1)",        note: "1.5\" ENT smurf tube for Screened Patio TV & WiiM Amp Pro" },
    { id: "AD-LIV-TV2", tier: 2, floor: "first", x: 350, y: 935, qty: 1, ent: '1.5" ENT', label: "AD-LIV-TV2 (×1)",     note: "1.5\" ENT smurf tube home-run to ADU Hub 304" },
    // Existing plan doorbell drops (1" ENT)
    { id: "EXT-NET1", tier: 0, floor: "first",  x: 2310, y: 797, qty: 0, ent: '1" ENT',   label: "EXT-NET1 (Doorbell)", note: "1\" ENT Front Doorbell Cat6 — verify home-run to Main Hub" },
    { id: "AD-LIV-NET1", tier: 0, floor: "first", x: 459, y: 960, qty: 0, ent: '1" ENT',  label: "AD-LIV-NET1 (ADU DB)",note: "1\" ENT ADU Doorbell Cat6 — home-run to ADU Hub 304" },
    // Tier 3 (Optional): Bedrooms (1.5" ENT at TVs)
    { id: "PRM-TV1",  tier: 3, floor: "second", x: 1320, y: 904, qty: 1, ent: '1.5" ENT', label: "Primary TV (×1)",     note: "1.5\" ENT smurf tube at Primary south TV wall" },
    { id: "AD-BED-TV1", tier: 3, floor: "first", x: 205, y: 470, qty: 1, ent: '1.5" ENT', label: "AD-BED-TV1 (×1)",     note: "1.5\" ENT smurf tube to ADU Hub 304" },
    // Tier 4 (Optional): Exterior Soffit PoE Cameras (1" ENT)
    { id: "CAM-NE",   tier: 4, floor: "first",  x: 2255, y: 605, qty: 1, ent: '1" ENT',   label: "Cam: Front Eave",     note: "1\" ENT soffit PoE blank plate w/ pull string" },
    { id: "CAM-POOL", tier: 4, floor: "first",  x: 1960, y: 935, qty: 1, ent: '1" ENT',   label: "Cam: East Pool",      note: "1\" ENT soffit PoE blank plate (>=6' from pool water)" },
    { id: "CAM-CAR",  tier: 4, floor: "first",  x: 520,  y: 930, qty: 1, ent: '1" ENT',   label: "Cam: Carport / ADU",  note: "1\" ENT soffit PoE blank plate" },
    { id: "CAM-WEST", tier: 4, floor: "first",  x: 1155, y: 525, qty: 1, ent: '1" ENT',   label: "Cam: West Driveway",  note: "1\" ENT soffit PoE blank plate" }
  ];

  // ---- TEST STATIONS (BOTH FLOORS + OUTDOORS) ----
  const STATIONS = [
    { id: "office",   name: "1st Fl Office Desk",       short: "Office",       floor: "first",  x: 2065, y: 495, target5g: -60, desc: "Primary WFH study behind Arched Door 101 (also has 2× wired Cat6A)." },
    { id: "living",   name: "Living Room Sofa",         short: "Living Sofa",  floor: "first",  x: 1790, y: 790, target5g: -55, desc: "Main downstairs lounge & TV zone overlooking the pool courtyard." },
    { id: "kitchen",  name: "Kitchen Island",           short: "Kitchen",      floor: "first",  x: 1515, y: 720, target5g: -58, desc: "Central galley kitchen & curved island hangout area." },
    { id: "nook",     name: "NE Reading Nook",          short: "Reading Nook", floor: "first",  x: 2170, y: 985, target5g: -65, desc: "Curved corner reading lounge with glass-block windows (Type V)." },
    { id: "patio",    name: "Screened Patio (PAT-TV1)", short: "Patio",        floor: "first",  x: 1270, y: 825, target5g: -62, desc: "Covered 154 SF outdoor lounge separated by exterior wall & Door 109." },
    { id: "pool",     name: "East Courtyard Pool",      short: "Plunge Pool",  floor: "first",  x: 1790, y: 1085, target5g: -65, desc: "Outdoor pool deck beyond brick & 12'×10' Low-E Door 108." },
    { id: "garage",   name: "2-Car Garage Center",      short: "Garage",       floor: "first",  x: 945,  y: 725, target5g: -68, desc: "523 SF garage (EV charger, GDO, workbench) — AP-6 pre-wired here." },
    { id: "adu_liv",  name: "ADU Living (Tom)",         short: "ADU Living",   floor: "first",  x: 335,  y: 805, target5g: -58, desc: "607 SF ADU across the 13' carport breezeway." },
    { id: "adu_bed",  name: "ADU Bedroom",              short: "ADU Bed",      floor: "first",  x: 275,  y: 495, target5g: -64, desc: "Far southwest corner of the 116-ft property." },
    { id: "primary",  name: "2nd Fl Primary Bedroom",   short: "Primary (2F)", floor: "second", x: 1300, y: 785, target5g: -58, desc: "Vaulted-ceiling Primary Suite on the south end of the 2nd floor." },
    { id: "bath3",    name: "2nd Fl Bath 3 & Closet",   short: "Bath 3 (2F)",  floor: "second", x: 1615, y: 690, target5g: -62, desc: "Spa primary bath with tiled shower & heated floors." },
    { id: "gameroom", name: "2nd Fl Game Room Desks",   short: "Game Rm (2F)", floor: "second", x: 2045, y: 740, target5g: -56, desc: "North 2nd-floor media lounge & dual-desk workstation (2× wired Cat6A)." }
  ];

  // ---- ARCHITECTURAL RF WALLS [x1, y1, x2, y2, material, floorFilter] ----
  // material: 'brick' (ext brick), 'glass' (Low-E glass), 'drywall' (interior), 'tile' (bath/wet wall)
  const WALLS = [
    // Main 1st Floor Exterior Envelope (Brick / Low-E)
    [1152, 530, 1802, 530, "brick", "first"],
    [1802, 378, 2164, 378, "brick", "first"],
    [1802, 378, 1802, 530, "brick", "first"],
    [2164, 378, 2164, 595, "brick", "first"],
    [2164, 595, 2255, 595, "brick", "first"],
    [2255, 595, 2255, 1072, "brick", "first"],
    [1966, 1072, 2255, 1072, "brick", "first"],
    [1966, 918, 1966, 1072, "brick", "first"],
    [1675, 918, 1895, 918, "glass", "first"],   // Door 108 12'x10' Low-E courtyard glass
    [1612, 918, 1675, 918, "brick", "first"],
    [1895, 918, 1966, 918, "brick", "first"],
    [1385, 918, 1612, 1072, "glass", "first"],  // Curved Dining Bay windows
    [1385, 530, 1385, 918, "brick", "first"],   // Kitchen / Screened Patio wall
    [1152, 530, 1152, 920, "brick", "first"],   // Garage / Mud+Patio firewall
    [740,  530, 1152, 530, "brick", "first"],   // Garage West
    [740,  530, 740,  920, "brick", "first"],   // Garage / Carport wall
    [740,  920, 1152, 920, "brick", "first"],   // Garage East
    // ADU Exterior Envelope
    [172,  378, 502,  378, "brick", "first"],
    [172,  378, 172,  960, "brick", "first"],
    [502,  378, 502,  925, "brick", "first"],
    [172,  960, 502,  925, "brick", "first"],
    // 1st Floor Interior Walls
    [1968, 378, 1968, 600, "drywall", "first"], // Office / Bath 1
    [1968, 600, 2164, 600, "drywall", "first"], // Office / Entry
    [1968, 600, 1968, 918, "drywall", "first"], // Living / Entry archway wall
    [1152, 692, 1385, 692, "brick",   "first"], // Mud Room / Screened Patio
    [172,  632, 502,  632, "drywall", "first"], // ADU Living / Bedroom+Bath
    [388,  378, 388,  632, "tile",    "first"], // ADU Bath wet wall
    // 2nd Floor Exterior & Interior Walls
    [1152, 528, 2202, 528, "brick",   "second"],
    [1152, 918, 2202, 918, "brick",   "second"],
    [1152, 528, 1152, 918, "brick",   "second"],
    [2202, 528, 2202, 918, "brick",   "second"],
    [1152, 642, 1488, 642, "drywall", "second"], // Primary Bed / Closet
    [1488, 528, 1488, 918, "tile",    "second"], // Primary / Bath 3 wet wall
    [1740, 528, 1740, 710, "tile",    "second"], // Bath 3 / Bath 2 wet wall
    [1892, 528, 1892, 860, "drywall", "second"], // Game Room / Bath 2 + Laundry
    [1684, 710, 1892, 710, "drywall", "second"]  // Laundry / Bath 2
  ];

  // Attenuation table (dB) per band
  const MAT_LOSS = {
    "6g":  { drywall: 4.6, tile: 8.0, glass: 9.0, brick: 12.5, floor: 13.5 },
    "5g":  { drywall: 3.4, tile: 6.2, glass: 7.0, brick: 9.8,  floor: 10.5 },
    "24g": { drywall: 2.2, tile: 4.0, glass: 4.2, brick: 6.0,  floor: 7.0 }
  };

  // Band RF parameters (Tx power dBm, 1m FSPL dB, path loss exponent)
  const BAND_RF = {
    "6g":  { tx: 21, fspl1m: 48.0, exp: 2.28, label: "6 GHz (WiFi 7)" },
    "5g":  { tx: 22, fspl1m: 46.4, exp: 2.16, label: "5 GHz (Primary)" },
    "24g": { tx: 20, fspl1m: 40.2, exp: 2.02, label: "2.4 GHz (IoT)" }
  };

  // ---- APP STATE ----
  const state = {
    config: "unifi_rec",
    aps: { ap1: true, ap2: true, ap3: true, ap4: true, ap5: true, ap6: false },
    hub: "mudroom",
    floor: "first",
    band: "best",
    selectedStation: "pool",
    showConduit: true,
    showCables: true,
    showDrops: true,
    tier1: true,
    tier2: true,
    tier3: false,
    tier4: false,
    opacity: 0.62,
    showSite: true,
    showElec: false,
    showGhost: false,
    vb: { ...VIEW_ALL }
  };

  // ---- MOUNT PURE VECTOR LAYERS ----
  function mountVectorLayers() {
    const data = window.FLOORPLAN_LAYERS;
    const defsEl = document.getElementById("plan-defs");
    const wifiDefsEl = document.getElementById("wifi-defs");
    if (data) {
      let allDefs = "";
      ["site", "first", "second", "elec1", "elec2"].forEach(k => {
        if (data[k]) {
          allDefs += data[k].defs;
          const slot = document.getElementById(`slot-${k}`);
          if (slot) slot.innerHTML = data[k].body;
        }
      });
      defsEl.innerHTML = allDefs;
    }

    // Exact architectural footprint clipPaths (1st floor incl. ADU/Carport/Garage/Patio/Courtyard Pool; 2nd floor hull)
    const aduHull = "M 171 373 L 503 373 L 503 928 L 414 928 L 414 964 L 171 964 Z";
    const mainAndGarageHull =
      "M 503 580 L 737 580 L 737 525 L 1804 525 L 1804 377 L 2164 377 L 2164 558 " +
      "L 2200 558 L 2200 592 L 2257 592 L 2257 1073 L 1965 1073 L 1965 1195 L 1375 1195 " +
      "L 1375 922 L 503 922 Z";
    const secondHull = "M 1150 526 L 2204 526 L 2204 920 L 1150 920 Z";

    wifiDefsEl.innerHTML = `
      <clipPath id="clip-wifi-first"><path d="${aduHull} ${mainAndGarageHull}" /></clipPath>
      <clipPath id="clip-wifi-second"><path d="${secondHull}" /></clipPath>
    `;

    const imgEl = document.getElementById("wifi-field-img");
    imgEl.setAttribute("x", FIELD_BOX.x);
    imgEl.setAttribute("y", FIELD_BOX.y);
    imgEl.setAttribute("width", FIELD_BOX.w);
    imgEl.setAttribute("height", FIELD_BOX.h);
  }

  function applyFloorVisibility() {
    const isFirst = state.floor === "first";
    const s1 = document.getElementById("slot-first");
    const s2 = document.getElementById("slot-second");
    const e1 = document.getElementById("slot-elec1");
    const e2 = document.getElementById("slot-elec2");
    const wifiSlot = document.getElementById("slot-wifi");

    s1.setAttribute("class", "plan-layer " + (isFirst ? "visible audio-under" : (state.showGhost ? "mode-ghost visible" : "mode-ghost")));
    s2.setAttribute("class", "plan-layer " + (!isFirst ? "visible audio-under" : (state.showGhost ? "mode-ghost visible" : "mode-ghost")));
    e1.classList.toggle("visible", state.showElec && isFirst);
    e2.classList.toggle("visible", state.showElec && !isFirst);
    wifiSlot.setAttribute("clip-path", isFirst ? "url(#clip-wifi-first)" : "url(#clip-wifi-second)");

    document.getElementById("compass-sheet-lbl").textContent = isFirst
      ? "A2.0 · 1ST FLOOR + ADU + POOL"
      : "A2.1 · 2ND FLOOR (PRIMARY & GAME)";
  }

  function applyViewBox() {
    const svg = document.getElementById("plan-svg");
    svg.setAttribute("viewBox", `${state.vb.x.toFixed(2)} ${state.vb.y.toFixed(2)} ${state.vb.w.toFixed(2)} ${state.vb.h.toFixed(2)}`);
    const zoomPct = Math.round((VIEW_ALL.w / state.vb.w) * 100);
    document.getElementById("zoom-readout").textContent = `${zoomPct}%`;
  }

  function fitBox(targetBox) {
    const frame = document.getElementById("map-frame");
    const rect = frame.getBoundingClientRect();
    const vw = Math.max(rect.width, 320);
    const vh = Math.max(rect.height, 240);
    const aspect = vw / vh;
    let w = targetBox.w * 1.04;
    let h = targetBox.h * 1.04;
    if (w / h > aspect) {
      h = w / aspect;
    } else {
      w = h * aspect;
    }
    const cx = targetBox.x + targetBox.w / 2;
    const cy = targetBox.y + targetBox.h / 2;
    state.vb = { x: cx - w / 2, y: cy - h / 2, w, h };
    applyViewBox();
  }

  function screenToWorld(clientX, clientY) {
    const frame = document.getElementById("map-frame");
    const rect = frame.getBoundingClientRect();
    const rx = (clientX - rect.left) / Math.max(1, rect.width);
    const ry = (clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: state.vb.x + rx * state.vb.w,
      y: state.vb.y + ry * state.vb.h
    };
  }

  function zoomAt(factor, clientX, clientY) {
    const frame = document.getElementById("map-frame");
    const rect = frame.getBoundingClientRect();
    const cx = clientX != null ? clientX : rect.left + rect.width / 2;
    const cy = clientY != null ? clientY : rect.top + rect.height / 2;
    const before = screenToWorld(cx, cy);

    const newW = Math.max(200, Math.min(4200, state.vb.w * factor));
    const ratio = newW / state.vb.w;
    const newH = state.vb.h * ratio;

    const rx = (cx - rect.left) / Math.max(1, rect.width);
    const ry = (cy - rect.top) / Math.max(1, rect.height);

    state.vb.w = newW;
    state.vb.h = newH;
    state.vb.x = before.x - rx * newW;
    state.vb.y = before.y - ry * newH;
    applyViewBox();
  }

  // ---- RF PHYSICS ENGINE ----
  function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax, rY = by - ay;
    const sX = dx - cx, sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return false;
    const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
    const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
    return t > 0.01 && t < 0.99 && u >= 0 && u <= 1;
  }

  function wallLossRF(x1, y1, x2, y2, band, evalFloor) {
    const tbl = MAT_LOSS[band];
    let loss = 0;
    for (let i = 0; i < WALLS.length; i++) {
      const w = WALLS[i];
      if (w[5] !== evalFloor) continue;
      if (segIntersect(x1, y1, x2, y2, w[0], w[1], w[2], w[3])) {
        loss += tbl[w[4]];
      }
    }
    return Math.min(loss, 36);
  }

  function getActiveAPs() {
    const cfg = CONFIGS[state.config];
    return AP_DEFS.filter(ap => state.aps[ap.id]).map(ap => ({
      ...ap,
      isMeshHop: cfg.isMesh && ap.id !== "ap1",
      txAdjust: cfg.isMesh ? -2.5 : 0 // Tabletop Nest nodes have lower antenna gain vs ceiling U7 Pro XG
    }));
  }

  function rssiFromAP(px, py, evalFloor, ap, band) {
    const rf = BAND_RF[band];
    const dHorizFt = Math.hypot(px - ap.x, py - ap.y) / PX_PER_FT;
    const dzFt = (evalFloor === ap.floor) ? 5.5 : 13.5; // Ceiling height vs opposite floor
    const dM = Math.max(1.0, Math.hypot(dHorizFt, dzFt) * 0.3048);

    let rssi = (rf.tx + ap.txAdjust) - rf.fspl1m - 10 * rf.exp * Math.log10(dM);

    // Directional pattern for AP-4 (U7 Outdoor) pointing toward Pool/Courtyard
    if (ap.outdoor && ap.aim != null) {
      const ang = Math.atan2(py - ap.y, px - ap.x);
      let diff = Math.abs(ang - ap.aim);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      const gain = 5.0 * Math.cos(diff) - 0.5;
      rssi += Math.max(-5.5, Math.min(4.8, gain));
    }

    // Floor slab attenuation (18" open-web trusses + subfloor/drywall)
    if (evalFloor !== ap.floor) {
      rssi -= MAT_LOSS[band].floor;
    }

    // Wall attenuation on evaluation floor
    rssi -= wallLossRF(ap.x, ap.y, px, py, band, evalFloor);
    return Math.max(-100, Math.min(-28, rssi));
  }

  function estThroughputMbps(rssi, band, isMeshHop) {
    let mbps = 0;
    if (band === "6g") {
      if (rssi >= -55) mbps = 2100;
      else if (rssi >= -65) mbps = 1350;
      else if (rssi >= -72) mbps = 680;
      else if (rssi >= -78) mbps = 220;
      else mbps = 0;
    } else if (band === "5g") {
      if (rssi >= -55) mbps = 1050;
      else if (rssi >= -65) mbps = 720;
      else if (rssi >= -72) mbps = 380;
      else if (rssi >= -78) mbps = 140;
      else if (rssi >= -84) mbps = 45;
      else mbps = 0;
    } else {
      if (rssi >= -60) mbps = 160;
      else if (rssi >= -72) mbps = 95;
      else if (rssi >= -82) mbps = 35;
      else mbps = 8;
    }
    // Wireless mesh backhaul penalty (~45% loss on 1st hop, more across brick to ADU)
    if (isMeshHop) mbps = Math.round(mbps * 0.52);
    return mbps;
  }

  function evalPoint(px, py, evalFloor, activeAPs) {
    const best = { "6g": -100, "5g": -100, "24g": -100 };
    const srv  = { "6g": null, "5g": null, "24g": null };

    for (let i = 0; i < activeAPs.length; i++) {
      const ap = activeAPs[i];
      ["6g", "5g", "24g"].forEach(b => {
        const val = rssiFromAP(px, py, evalFloor, ap, b);
        if (val > best[b]) {
          best[b] = val;
          srv[b] = ap;
        }
      });
    }

    // Best usable band prioritizes 6GHz (>=-68), then 5GHz (>=-74), else 2.4GHz
    let pickBand = "24g";
    if (best["6g"] >= -68) pickBand = "6g";
    else if (best["5g"] >= -74) pickBand = "5g";

    const chosenBand = state.band === "best" ? pickBand : state.band;
    const chosenRssi = best[chosenBand];
    const chosenAp = srv[chosenBand];
    const mbps = estThroughputMbps(chosenRssi, chosenBand, chosenAp && chosenAp.isMeshHop);

    return {
      r6: best["6g"], r5: best["5g"], r24: best["24g"],
      pickBand, chosenBand, chosenRssi, chosenAp, mbps
    };
  }

  // ---- HEATMAP COLOR RAMP (-88 dBm -> -35 dBm) ----
  function rssiToColor(rssi) {
    // Smooth perceptual green -> lime -> amber -> coral -> transparent slate
    const t = Math.max(0, Math.min(1, (rssi + 88) / 50)); // -88 => 0, -38 => 1
    if (rssi < -86) return [120, 130, 145, Math.round(40 * Math.max(0, (rssi + 94) / 8))];
    let r, g, b;
    if (t < 0.30) {
      const k = t / 0.30; // red/coral -> amber
      r = Math.round(220 + (245 - 220) * k);
      g = Math.round(68  + (158 - 68)  * k);
      b = Math.round(55  + (11  - 55)  * k);
    } else if (t < 0.62) {
      const k = (t - 0.30) / 0.32; // amber -> yellow-green
      r = Math.round(245 + (132 - 245) * k);
      g = Math.round(158 + (204 - 158) * k);
      b = Math.round(11  + (22  - 11)  * k);
    } else {
      const k = (t - 0.62) / 0.38; // yellow-green -> emerald/teal
      r = Math.round(132 + (16  - 132) * k);
      g = Math.round(204 + (185 - 204) * k);
      b = Math.round(22  + (129 - 22)  * k);
    }
    const alpha = Math.round(165 + 70 * t);
    return [r, g, b, alpha];
  }

  function renderHeatmap(activeAPs) {
    const imgData = offCtx.createImageData(GRID_W, GRID_H);
    const buf = imgData.data;
    const dx = FIELD_BOX.w / GRID_W;
    const dy = FIELD_BOX.h / GRID_H;
    const fl = state.floor;

    for (let gy = 0; gy < GRID_H; gy++) {
      const py = FIELD_BOX.y + (gy + 0.5) * dy;
      for (let gx = 0; gx < GRID_W; gx++) {
        const px = FIELD_BOX.x + (gx + 0.5) * dx;
        const res = evalPoint(px, py, fl, activeAPs);
        const val = state.band === "best"
          ? Math.max(res.r6, res.r5, res.r24 - 6)
          : res.chosenRssi;
        const [r, g, b, a] = rssiToColor(val);
        const idx = (gy * GRID_W + gx) * 4;
        buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = a;
      }
    }
    offCtx.putImageData(imgData, 0, 0);
    document.getElementById("wifi-field-img").setAttribute("href", offCanvas.toDataURL("image/png"));

    // Legend ramp
    document.getElementById("legend-ramp").style.background =
      "linear-gradient(90deg, #dc4437 0%, #f59e0b 32%, #84cc16 64%, #10b981 100%)";

    const notes = {
      best: "Showing strongest usable band per pixel (6 GHz prioritized ≥ -68 dBm, then 5 GHz ≥ -74 dBm, else 2.4 GHz).",
      "6g": "6 GHz (WiFi 7) — ultra-fast 1.5–4+ Gbps but attenuates steeply through brick (-12.5 dB), Low-E glass (-9 dB) & floors (-13.5 dB).",
      "5g": "5 GHz (Primary) — workhorse band (400–1,000+ Mbps) for laptops, video calls, Apple TV & WiiM audio.",
      "24g": "2.4 GHz (IoT & Range) — penetrates brick & yard best for Google Home smart switches, Nest cameras & garage/driveway."
    };
    document.getElementById("legend-note").textContent = notes[state.band];
  }

  // ---- SVG OVERLAY: HUB, SMURF-TUBE / PVC CONDUITS, CAT6A RUNS, APs, DROPS & STATIONS ----
  function renderOverlay(activeAPs) {
    const hub = HUBS[state.hub];
    const cfg = CONFIGS[state.config];
    const fl = state.floor;
    const aduHub = { x: 345, y: 580 };
    const riser2F = { x: 1720, y: 835 };
    let html = "";

    // 0. SMURF-TUBE (ENT) & PRE-SLAB SCHEDULE 40 PVC BACKBONE OVERLAY
    if (state.showConduit) {
      if (fl === "first") {
        html += `
          <!-- Pre-Slab / Trench Sch 40 PVC (Purple Bold Dashed — MUST SET BEFORE CONCRETE POUR!) -->
          <path d="M 2295 725 L ${hub.x} ${hub.y}" fill="none" stroke="#7c3aed" stroke-width="4.2" stroke-dasharray="9,5" opacity="0.9" />
          <text x="${(2295 + hub.x) / 2}" y="${(725 + hub.y) / 2 - 12}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#6d28d9" paint-order="stroke" stroke="#ffffff" stroke-width="4">1.25" PVC ISP Fiber Entry</text>

          <!-- 1.5" ENT Ceiling Trunk (Main -> Garage) + 1.5" Slab/Trench PVC Across 13' Carport -> ADU Hub 304 -->
          <path d="M ${hub.x} ${hub.y} L 740 615" fill="none" stroke="#ea580c" stroke-width="3.8" opacity="0.82" />
          <text x="${(hub.x + 740) / 2}" y="596" text-anchor="middle" font-size="11" font-weight="800" fill="#c2410c" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">1.5" ENT Garage Trunk</text>

          <path d="M 740 615 L 502 615 L ${aduHub.x} ${aduHub.y}" fill="none" stroke="#7c3aed" stroke-width="4.6" stroke-dasharray="8,5" opacity="0.92" />
          <text x="620" y="600" text-anchor="middle" font-size="11.5" font-weight="800" fill="#6d28d9" paint-order="stroke" stroke="#ffffff" stroke-width="4">1.5" Slab PVC (13' Carport — Pre-Pour!)</text>

          <!-- 1.25" PVC ADU Resale Separate-ISP Stub -->
          <line x1="505" y1="580" x2="${aduHub.x}" y2="${aduHub.y}" stroke="#7c3aed" stroke-width="3.8" stroke-dasharray="6,4" opacity="0.9" />
          <text x="442" y="566" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6d28d9" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">1.25" ADU ISP Stub</text>

          <!-- 2x 2" Vertical Riser to 2nd Floor Pull Box -->
          <path d="M ${hub.x} ${hub.y} L ${riser2F.x} ${riser2F.y}" fill="none" stroke="#d97706" stroke-width="4.5" stroke-dasharray="11,5" opacity="0.88" />
          <g transform="translate(${riser2F.x}, ${riser2F.y})">
            <rect x="-46" y="-15" width="92" height="30" rx="6" fill="#fffbeb" stroke="#d97706" stroke-width="2.4" />
            <text x="0" y="-1" text-anchor="middle" font-size="10" font-weight="800" fill="#b45309">2× 2" RISER UP</text>
            <text x="0" y="10" text-anchor="middle" font-size="8.5" font-weight="700" fill="#92400e">To 2F Pull Box</text>
          </g>

          <!-- Pre-Pour Under-Slab Floor Boxes (Office Desk, Island, Sofa) -->
          <path d="M ${hub.x} ${hub.y} Q 1680 470 2065 495" fill="none" stroke="#7c3aed" stroke-width="3" stroke-dasharray="6,4" opacity="0.72" />
          <g transform="translate(2065, 462)">
            <rect x="-54" y="-11" width="108" height="22" rx="4" fill="#f3e8ff" stroke="#7c3aed" stroke-width="1.8" />
            <text x="0" y="4" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6d28d9">FB: 1" Slab PVC+Pwr</text>
          </g>
          <g transform="translate(1535, 765)">
            <rect x="-48" y="-10" width="96" height="20" rx="4" fill="#f3e8ff" stroke="#7c3aed" stroke-width="1.5" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="800" fill="#6d28d9">Island Slab PVC</text>
          </g>
          <g transform="translate(1795, 832)">
            <rect x="-44" y="-10" width="88" height="20" rx="4" fill="#f3e8ff" stroke="#7c3aed" stroke-width="1.5" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="800" fill="#6d28d9">Sofa Floor Box</text>
          </g>

          <!-- EV 1" EMT/PVC Charger Stubs -->
          <g transform="translate(815, 845)">
            <rect x="-40" y="-11" width="80" height="22" rx="4" fill="#ecfdf5" stroke="#059669" stroke-width="1.8" />
            <text x="0" y="4" text-anchor="middle" font-size="9.5" font-weight="800" fill="#047857">EV 1" Conduit</text>
          </g>
          <g transform="translate(690, 845)">
            <rect x="-44" y="-11" width="88" height="22" rx="4" fill="#ecfdf5" stroke="#059669" stroke-width="1.8" />
            <text x="0" y="4" text-anchor="middle" font-size="9.5" font-weight="800" fill="#047857">Carport EV 1"</text>
          </g>

          <!-- ADU Sub-Hub (Closet 304 — 28" Cabinet + 120V Power) -->
          <g transform="translate(${aduHub.x}, ${aduHub.y})">
            <rect x="-44" y="-17" width="88" height="34" rx="6" fill="#1e1b4b" stroke="#a855f7" stroke-width="2.4" />
            <text x="0" y="-2" text-anchor="middle" font-size="10.5" font-weight="800" fill="#e9d5ff">ADU HUB 304</text>
            <text x="0" y="10" text-anchor="middle" font-size="8.5" font-weight="700" fill="#cbd5e1">28" Cab + Pwr</text>
          </g>

          <!-- Soundproof Wall & NEC Pool Warnings -->
          <text x="1885" y="520" text-anchor="middle" font-size="10" font-weight="800" fill="#b91c1c" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">Soundproof Wall: Offset Boxes + Putty Pads</text>
          <text x="1790" y="968" text-anchor="middle" font-size="10" font-weight="800" fill="#b91c1c" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">NEC 680.22: Keep Outlets ≥6' from Pool</text>
        `;
      } else {
        // 2ND FLOOR RISER PULL BOX & SMURF-TUBE DISTRIBUTION + POCKET DOOR WARNING
        html += `
          <!-- 2F Riser Pull Box (fed by 2x 2" Risers from 1F Hub) -->
          <g transform="translate(${riser2F.x}, ${riser2F.y})">
            <rect x="-52" y="-18" width="104" height="36" rx="7" fill="#fffbeb" stroke="#d97706" stroke-width="2.8" />
            <text x="0" y="-2" text-anchor="middle" font-size="11" font-weight="800" fill="#b45309">2F RISER BOX</text>
            <text x="0" y="11" text-anchor="middle" font-size="9" font-weight="700" fill="#92400e">2× 2" from 1F Hub</text>
          </g>

          <!-- 2F Smurf-Tube Branches from 2F Riser Pull Box -->
          <path d="M ${riser2F.x} ${riser2F.y} Q 1880 760 2035 695" fill="none" stroke="#ea580c" stroke-width="2.8" stroke-dasharray="7,4" opacity="0.8" />
          <path d="M ${riser2F.x} ${riser2F.y} Q 1585 805 1455 755" fill="none" stroke="#ea580c" stroke-width="2.8" stroke-dasharray="7,4" opacity="0.8" />
          <path d="M ${riser2F.x} ${riser2F.y} Q 1920 670 2066 558" fill="none" stroke="#ea580c" stroke-width="3.2" opacity="0.8" />
          <path d="M ${riser2F.x} ${riser2F.y} L 1990 830" fill="none" stroke="#0284c7" stroke-width="2.6" stroke-dasharray="6,4" opacity="0.8" />
          ${state.tier3 ? `<path d="M ${riser2F.x} ${riser2F.y} Q 1520 895 1320 904" fill="none" stroke="#ea580c" stroke-width="3.2" opacity="0.8" />` : ""}

          <!-- Critical 2F Framing Warnings from Nov 12 Conduit PDF -->
          <g transform="translate(1315, 622)">
            <rect x="-125" y="-13" width="250" height="26" rx="5" fill="#fef2f2" stroke="#dc2626" stroke-width="2" />
            <text x="0" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#b91c1c">POCKET DOORS 207/208: Fur Headboard Wall or Floor Boxes!</text>
          </g>
          <text x="1488" y="718" text-anchor="middle" font-size="9.5" font-weight="800" fill="#b91c1c" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">Staggered Wall: Offset + Putty</text>
          <text x="1892" y="640" text-anchor="middle" font-size="9.5" font-weight="800" fill="#b91c1c" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">Staggered Wall: Offset + Putty</text>
        `;
      }
    }

    // 1. Cat6A home-run cable lines from Hub (or via ADU Hub 304 / 2F Riser Box when Conduit is active)
    if (state.showCables) {
      AP_DEFS.forEach(ap => {
        const isActive = state.aps[ap.id];
        if (!isActive && ap.id !== "ap6") return;
        const isMesh = cfg.isMesh && ap.id !== "ap1";
        const color = isMesh ? "#dc2626" : (isActive ? "#0f766e" : "#94a3b8");
        const dash = isMesh ? "7,5" : (ap.floor !== fl ? "4,4" : "none");
        const opacity = ap.floor === fl ? 0.62 : 0.22;
        const src = (state.showConduit && ap.id === "ap5") ? aduHub
          : (state.showConduit && ap.floor === "second" && fl === "second") ? riser2F
          : hub;
        const midX = (src.x + ap.x) * 0.5;
        const midY = Math.min(src.y, ap.y) - 18;
        html += `<path d="M ${src.x} ${src.y} Q ${midX} ${midY} ${ap.x} ${ap.y}" fill="none" stroke="${color}" stroke-width="${isActive ? 2.4 : 1.5}" stroke-dasharray="${dash}" opacity="${opacity}" />`;
      });

      if (state.showDrops) {
        ETHERNET_DROPS.forEach(d => {
          if (d.tier === 1 && !state.tier1) return;
          if (d.tier === 2 && !state.tier2) return;
          if (d.tier === 3 && !state.tier3) return;
          if (d.tier === 4 && !state.tier4) return;
          if (d.floor !== fl) return;
          const isAdu = d.x < 550;
          const src = (state.showConduit && isAdu) ? aduHub
            : (state.showConduit && d.floor === "second") ? riser2F
            : hub;
          const col = d.tier === 1 ? "#1d4ed8" : d.tier === 2 ? "#047857" : d.tier === 3 ? "#d97706" : d.tier === 4 ? "#475569" : "#b91c1c";
          html += `<line x1="${src.x}" y1="${src.y}" x2="${d.x}" y2="${d.y}" stroke="${col}" stroke-width="1.4" stroke-dasharray="3,4" opacity="0.38" />`;
        });
      }
    }

    // 2. Main Network Hub Badge
    if (fl === "first") {
      html += `
        <g class="hub-pin" transform="translate(${hub.x}, ${hub.y})">
          <rect x="-46" y="-19" width="92" height="38" rx="7" fill="#0f172a" stroke="#f59e0b" stroke-width="2.8" />
          <text x="0" y="-2" text-anchor="middle" font-size="12" font-weight="800" fill="#fbbf24">${hub.short}</text>
          <text x="0" y="12" text-anchor="middle" font-size="9.5" font-weight="700" fill="#e2e8f0">6U / PoE+</text>
        </g>
      `;
    }

    // 3. Wall Ethernet & Smurf-Tube Drop Markers
    if (state.showDrops) {
      ETHERNET_DROPS.forEach(d => {
        if (d.tier === 1 && !state.tier1) return;
        if (d.tier === 2 && !state.tier2) return;
        if (d.tier === 3 && !state.tier3) return;
        if (d.tier === 4 && !state.tier4) return;
        if (d.floor !== fl) return;
        const fill = d.tier === 1 ? "#1d4ed8" : d.tier === 2 ? "#047857" : d.tier === 3 ? "#d97706" : d.tier === 4 ? "#334155" : "#b91c1c";
        const entTag = state.showConduit && d.ent ? ` [${d.ent}]` : "";
        html += `
          <g transform="translate(${d.x}, ${d.y})">
            <rect x="-9" y="-9" width="18" height="18" rx="4" fill="${fill}" stroke="#ffffff" stroke-width="2" />
            <text x="0" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${d.tier === 4 ? "C" : "E"}</text>
            <text x="0" y="-13" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="3.5">${d.label}${entTag}</text>
          </g>
        `;
      });
    }

    // 4. Access Point Markers (with 1" ENT ring callout when Conduit active)
    AP_DEFS.forEach(ap => {
      const isActive = state.aps[ap.id];
      const sameFloor = ap.floor === fl;
      const isMesh = cfg.isMesh && ap.id !== "ap1";
      const op = isActive ? (sameFloor ? 1.0 : 0.48) : 0.4;
      const ringCol = !isActive ? "#94a3b8" : (isMesh ? "#dc2626" : (ap.outdoor ? "#0284c7" : "#059669"));
      const entTag = (state.showConduit && sameFloor) ? " · 1\" ENT" : "";
      html += `
        <g class="ap-pin" data-ap="${ap.id}" transform="translate(${ap.x}, ${ap.y})" opacity="${op}" style="cursor:pointer;">
          ${isActive && sameFloor ? `<circle r="30" fill="none" stroke="${ringCol}" stroke-width="2" stroke-dasharray="5,4" opacity="0.7" />` : ""}
          <circle r="17" fill="#ffffff" stroke="${ringCol}" stroke-width="3.5" />
          <circle r="6" fill="${ringCol}" />
          <text x="0" y="32" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="4">${ap.code}${!sameFloor ? (ap.floor === "second" ? " (2F)" : " (1F)") : ""}${!isActive ? " [Pre]" : ""}${entTag}</text>
        </g>
      `;
    });

    // 5. Clickable Test Station Pins (for active floor)
    STATIONS.filter(st => st.floor === fl).forEach(st => {
      const res = evalPoint(st.x, st.y, fl, activeAPs);
      const sel = st.id === state.selectedStation;
      const qCol = res.chosenRssi >= -62 ? "#059669" : res.chosenRssi >= -72 ? "#d97706" : "#dc2626";
      html += `
        <g class="st-pin" data-st="${st.id}" transform="translate(${st.x}, ${st.y})" style="cursor:pointer;">
          ${sel ? `<circle r="21" fill="none" stroke="#111827" stroke-width="2.8" stroke-dasharray="4,3" />` : ""}
          <circle r="13.5" fill="${qCol}" stroke="#ffffff" stroke-width="2.6" />
          <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="800" fill="#ffffff">${Math.round(res.chosenRssi)}</text>
          <text x="0" y="-18" text-anchor="middle" font-size="12" font-weight="700" fill="#111827" paint-order="stroke" stroke="#ffffff" stroke-width="4">${st.short}</text>
        </g>
      `;
    });

    const overlayEl = document.getElementById("slot-wifi-overlay");
    overlayEl.innerHTML = html;

    overlayEl.querySelectorAll(".st-pin").forEach(el => {
      el.addEventListener("click", e => {
        e.stopPropagation();
        state.selectedStation = el.dataset.st;
        updateAll();
      });
    });
    overlayEl.querySelectorAll(".ap-pin").forEach(el => {
      el.addEventListener("click", e => {
        e.stopPropagation();
        const id = el.dataset.ap;
        state.aps[id] = !state.aps[id];
        renderControls();
        updateAll();
      });
    });
  }

  // ---- RIGHT SIDEBAR: SIGNAL INSPECTOR, COVERAGE SCORECARD & BOM ----
  function renderInspector(activeAPs) {
    const st = STATIONS.find(s => s.id === state.selectedStation) || STATIONS[0];
    const res = evalPoint(st.x, st.y, st.floor, activeAPs);
    const cfg = CONFIGS[state.config];

    const quality = res.chosenRssi >= -60 ? ["Excellent", "var(--emerald)"]
      : res.chosenRssi >= -70 ? ["Strong", "var(--emerald)"]
      : res.chosenRssi >= -76 ? ["Fair", "var(--amber)"]
      : ["Weak / Drop Risk", "var(--danger)"];

    const meshWarning = (res.chosenAp && res.chosenAp.isMeshHop)
      ? `<div class="decision-callout" style="border-color:var(--danger); background:var(--danger-soft);">
           <strong style="color:var(--danger);">Wireless Backhaul Penalty:</strong> Served via wireless mesh hop — effective throughput is cut ~48% and high client load (Nest cams + smart switches) triggers periodic reboots.
         </div>`
      : "";

    document.getElementById("station-card").innerHTML = `
      <div class="card-title">
        <span>${st.name}</span>
        <span style="color:${quality[1]}; font-weight:800;">${quality[0]}</span>
      </div>
      <div style="font-size:11.5px; color:var(--ink-secondary); margin-bottom:8px;">${st.desc}</div>
      <div class="metric-grid">
        <div class="metric-box">
          <div class="metric-lbl">Active Band RSSI</div>
          <div class="metric-val" style="color:${quality[1]}">${res.chosenRssi.toFixed(0)} dBm</div>
        </div>
        <div class="metric-box">
          <div class="metric-lbl">Est. Real Speed</div>
          <div class="metric-val">${res.mbps >= 1000 ? (res.mbps / 1000).toFixed(1) + " Gbps" : res.mbps + " Mbps"}</div>
        </div>
        <div class="metric-box">
          <div class="metric-lbl">6 GHz / 5 GHz</div>
          <div class="metric-val" style="font-size:12.5px;">${res.r6.toFixed(0)} / ${res.r5.toFixed(0)} dBm</div>
        </div>
        <div class="metric-box">
          <div class="metric-lbl">Serving AP</div>
          <div class="metric-val" style="font-size:12.5px;">${res.chosenAp ? res.chosenAp.code : "None"}</div>
        </div>
      </div>
      <div style="font-size:11px; color:var(--ink-secondary);">
        <strong>2.4 GHz IoT Signal:</strong> ${res.r24.toFixed(0)} dBm · <strong>Backhaul:</strong> ${res.chosenAp && res.chosenAp.isMeshHop ? "Wireless Mesh Hop" : "Wired Cat6A in 1\" ENT"}
      </div>
      ${meshWarning}
    `;

    // Whole-Property Coverage Scorecard
    const scoreIds = ["office", "living", "pool", "patio", "adu_liv", "primary", "gameroom", "garage"];
    const bars = scoreIds.map(id => {
      const s = STATIONS.find(x => x.id === id);
      const r = evalPoint(s.x, s.y, s.floor, activeAPs);
      const pct = Math.max(8, Math.min(100, Math.round(((r.r5 + 90) / 50) * 100)));
      const col = r.r5 >= -65 ? "var(--emerald)" : r.r5 >= -74 ? "var(--amber)" : "var(--danger)";
      return `
        <div class="meter-row">
          <div class="meter-head">
            <span><strong>${s.short}</strong> · <span style="color:var(--ink-secondary)">${r.chosenAp ? r.chosenAp.code : "—"} (${r.mbps >= 1000 ? (r.mbps/1000).toFixed(1)+"G" : r.mbps+"M"})</span></span>
            <span style="font-family:var(--font-mono); font-weight:700;">${r.r5.toFixed(0)} dBm</span>
          </div>
          <div class="meter-track"><div class="meter-fill" style="width:${pct}%; background:${col};"></div></div>
        </div>
      `;
    }).join("");

    document.getElementById("coverage-summary-card").innerHTML = `
      <div class="card-title"><span>Whole-Property 5 GHz Scorecard</span></div>
      ${bars}
    `;

    // Pre-Drywall Wiring, Smurf-Tube Conduit & Hardware BOM
    const activeApCount = activeAPs.length;
    let drops = 6; // 6 ceiling/outdoor AP Cat6A drops (incl. Garage pre-wire)
    let wireMin = 1050;
    let wireMax = 1450;
    const wireRows = [["6× AP Cat6A Drops (incl. Garage pre-wire)", "$1,050–$1,450"]];
    if (state.tier1) { drops += 4; wireMin += 550; wireMax += 750; wireRows.push(["Tier 1: Office (×2) & Game Desk (×2)", "$550–$750"]); }
    if (state.tier2) { drops += 5; wireMin += 700; wireMax += 1000; wireRows.push(["Tier 2: TVs & WiiM Audio (5 drops)", "$700–$1,000"]); }
    if (state.tier3) { drops += 2; wireMin += 325; wireMax += 475; wireRows.push(["Optional Tier 3: Bedrooms (+2 drops)", "$325–$475"]); }
    if (state.tier4) { drops += 4; wireMin += 700; wireMax += 1000; wireRows.push(["Optional Tier 4: Soffit PoE Cams (+4)", "$700–$1,000"]); }

    if (state.showConduit) {
      wireMin += 1150; wireMax += 1850;
      wireRows.push(["Full Smurf-Tube (1\"/1.5\"/2\" ENT) + Pre-Slab Sch 40 PVC", "$1,150–$1,850"]);
    } else {
      wireMin += 450; wireMax += 750;
      wireRows.push(["Basic 1\" ISP + ADU Conduits & Patch Panel", "$450–$750"]);
    }

    const apHwCost = cfg.isMesh ? 0 : activeAPs.reduce((s, a) => s + a.price, 0);
    const hwTotal = cfg.isMesh ? 0 : (apHwCost + cfg.gatewayCost + cfg.switchCost + cfg.upsCost);

    document.getElementById("top-ap-count").textContent = activeApCount;
    document.getElementById("top-drop-count").textContent = drops;
    document.getElementById("top-wiring-cost").textContent = `$${wireMin.toLocaleString()}–$${wireMax.toLocaleString()}`;

    document.getElementById("bom-card").innerHTML = `
      <div class="card-title">
        <span>Pre-Drywall Wiring &amp; Conduit</span>
        <span style="font-family:var(--font-mono); color:var(--emerald);">${drops} Drops</span>
      </div>
      ${wireRows.map(([k, v]) => `<div class="bom-row"><span>${k}</span><span style="font-family:var(--font-mono)">${v}</span></div>`).join("")}
      <div class="bom-total"><span>Est. Pre-Drywall Total</span><strong>$${wireMin.toLocaleString()}–$${wireMax.toLocaleString()}</strong></div>
      <div class="bom-row" style="margin-top:6px;">
        <span>Move-In Hardware (${cfg.isMesh ? "Existing Nest Mesh" : activeApCount + "× UniFi APs + GW + PoE + UPS"})</span>
        <span style="font-family:var(--font-mono); font-weight:700;">${cfg.isMesh ? "Owned ($0)" : "$" + hwTotal.toLocaleString()}</span>
      </div>
      <div style="font-size:10.5px; color:var(--ink-muted); margin-top:6px;">
        <strong>No-Attic Builder Spec:</strong> Sch 40 PVC under slabs BEFORE pour · 1.5" ENT at TVs · 1" ENT at APs/data/cams · 2×2" risers to 2F Pull Box · max 180° sweeps + nylon pull strings.
      </div>
    `;
  }

  // ---- CONTROLS & INTERACTIONS ----
  function renderControls() {
    document.getElementById("config-options").innerHTML = Object.values(CONFIGS).map(c => `
      <button class="opt-btn" data-cfg="${c.id}" data-active="${state.config === c.id}">
        <div class="opt-head">
          <span>${c.name}</span>
          <span class="badge-inline ${c.isMesh ? "badge-mesh" : "badge-wired"}">${c.badge}</span>
        </div>
        <div class="opt-meta">${c.meta}</div>
      </button>
    `).join("");

    document.querySelectorAll("#config-options .opt-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.config = btn.dataset.cfg;
        state.aps = { ...CONFIGS[state.config].aps };
        renderControls();
        updateAll();
      });
    });

    document.getElementById("ap-toggles").innerHTML = AP_DEFS.map(ap => `
      <div class="ap-toggle-chip" data-ap="${ap.id}" data-on="${state.aps[ap.id]}">
        <div>
          <strong>${ap.code}</strong>
          <span>${ap.short}</span>
        </div>
        <span style="font-weight:800; color:${state.aps[ap.id] ? "var(--emerald)" : "var(--ink-muted)"};">${state.aps[ap.id] ? "ON" : "OFF"}</span>
      </div>
    `).join("");

    document.querySelectorAll("#ap-toggles .ap-toggle-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const id = chip.dataset.ap;
        state.aps[id] = !state.aps[id];
        renderControls();
        updateAll();
      });
    });

    document.getElementById("station-chips").innerHTML = STATIONS.map(st => `
      <button class="station-chip" data-st="${st.id}" data-active="${st.id === state.selectedStation}">${st.short}</button>
    `).join("");

    document.querySelectorAll(".station-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        const st = STATIONS.find(s => s.id === btn.dataset.st);
        state.selectedStation = st.id;
        if (st.floor !== state.floor) {
          state.floor = st.floor;
          document.querySelectorAll("#floor-switch .floor-btn").forEach(b => b.dataset.active = String(b.dataset.floor === state.floor));
          applyFloorVisibility();
        }
        updateAll();
      });
    });
  }

  let cachedAPs = [];
  function updateAll() {
    cachedAPs = getActiveAPs();
    renderHeatmap(cachedAPs);
    renderOverlay(cachedAPs);
    renderInspector(cachedAPs);
    document.querySelectorAll(".station-chip").forEach(b => {
      b.dataset.active = String(b.dataset.st === state.selectedStation);
    });
  }

  function wireEvents() {
    document.querySelectorAll("#floor-switch .floor-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.floor = btn.dataset.floor;
        document.querySelectorAll("#floor-switch .floor-btn").forEach(b => b.dataset.active = String(b === btn));
        if (state.floor === "second") {
          fitBox(VIEW_MAIN);
        }
        applyFloorVisibility();
        updateAll();
      });
    });

    document.querySelectorAll("#band-tabs .band-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.band = btn.dataset.band;
        document.querySelectorAll("#band-tabs .band-btn").forEach(b => b.dataset.active = String(b === btn));
        updateAll();
      });
    });

    document.querySelectorAll("#hub-mode-row .seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.hub = btn.dataset.hub;
        document.querySelectorAll("#hub-mode-row .seg-btn").forEach(b => b.dataset.active = String(b === btn));
        document.getElementById("hub-decision-note").innerHTML =
          `<strong>${HUBS[state.hub].name}:</strong> ${HUBS[state.hub].note}`;
        updateAll();
      });
    });

    const bindChk = (id, key) => {
      document.getElementById(id).addEventListener("change", e => {
        state[key] = e.target.checked;
        updateAll();
      });
    };
    const syncConduitUI = () => {
      document.getElementById("chk-conduit").checked = state.showConduit;
      document.getElementById("btn-layer-conduit").classList.toggle("active", state.showConduit);
      updateAll();
    };
    document.getElementById("chk-conduit").addEventListener("change", e => {
      state.showConduit = e.target.checked;
      syncConduitUI();
    });
    document.getElementById("btn-layer-conduit").addEventListener("click", () => {
      state.showConduit = !state.showConduit;
      syncConduitUI();
    });

    bindChk("chk-cables", "showCables");
    bindChk("chk-drops", "showDrops");
    bindChk("chk-tier1", "tier1");
    bindChk("chk-tier2", "tier2");
    bindChk("chk-tier3", "tier3");
    bindChk("chk-tier4", "tier4");

    // Opacity slider
    const opSlider = document.getElementById("opacity-slider");
    const opVal = document.getElementById("opacity-val");
    opSlider.addEventListener("input", () => {
      state.opacity = Number(opSlider.value) / 100;
      opVal.textContent = `${opSlider.value}%`;
      document.getElementById("wifi-field-img").style.opacity = String(state.opacity);
      const hasHeat = state.opacity > 0.05;
      document.getElementById("slot-first").classList.toggle("audio-under", hasHeat && state.floor === "first");
      document.getElementById("slot-second").classList.toggle("audio-under", hasHeat && state.floor === "second");
    });

    // Themes
    document.querySelectorAll(".theme-swatch").forEach(sw => {
      sw.addEventListener("click", () => {
        document.documentElement.setAttribute("data-theme", sw.dataset.theme);
        document.querySelectorAll(".theme-swatch").forEach(b => b.classList.toggle("active", b === sw));
      });
    });

    // Zoom & Fit buttons
    document.getElementById("btn-zoom-in").addEventListener("click", () => zoomAt(1 / 1.28));
    document.getElementById("btn-zoom-out").addEventListener("click", () => zoomAt(1.28));
    document.getElementById("btn-fit-all").addEventListener("click", () => fitBox(VIEW_ALL));
    document.getElementById("btn-fit-main").addEventListener("click", () => fitBox(VIEW_MAIN));
    document.getElementById("btn-fit-adu").addEventListener("click", () => fitBox(VIEW_ADU));

    document.getElementById("btn-layer-site").addEventListener("click", e => {
      state.showSite = !state.showSite;
      document.getElementById("slot-site").classList.toggle("visible", state.showSite);
      e.currentTarget.classList.toggle("active", state.showSite);
    });
    document.getElementById("btn-layer-elec").addEventListener("click", e => {
      state.showElec = !state.showElec;
      e.currentTarget.classList.toggle("active", state.showElec);
      applyFloorVisibility();
    });
    document.getElementById("btn-layer-ghost").addEventListener("click", e => {
      state.showGhost = !state.showGhost;
      e.currentTarget.classList.toggle("active", state.showGhost);
      applyFloorVisibility();
    });

    // Pointer Pan, Touch Pinch-Zoom, Wheel Zoom & Live RF Cursor Probe
    const frame = document.getElementById("map-frame");
    const probe = document.getElementById("cursor-probe");
    let isPanning = false, wasDragging = false, panStart = null, panStartVb = null, pinchDist = null;

    frame.addEventListener("pointerdown", e => {
      if (e.target.closest(".bottom-dock")) return;
      if (e.button !== 0 && e.button !== 1) return;
      isPanning = true;
      wasDragging = false;
      panStart = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
      panStartVb = { ...state.vb };
    });

    frame.addEventListener("pointermove", e => {
      if (isPanning && panStart) {
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        if (!wasDragging && Math.hypot(dx, dy) > 4) {
          wasDragging = true;
          frame.classList.add("panning");
          probe.style.display = "none";
          try { frame.setPointerCapture(panStart.pointerId); } catch (_) {}
        }
        if (wasDragging) {
          const rect = frame.getBoundingClientRect();
          state.vb.x = panStartVb.x - (dx / Math.max(1, rect.width)) * panStartVb.w;
          state.vb.y = panStartVb.y - (dy / Math.max(1, rect.height)) * panStartVb.h;
          applyViewBox();
          return;
        }
      }

      if (e.pointerType === "touch" || e.target.closest(".bottom-dock")) {
        probe.style.display = "none";
        return;
      }
      const p = screenToWorld(e.clientX, e.clientY);
      if (p.x < FIELD_BOX.x || p.x > FIELD_BOX.x + FIELD_BOX.w || p.y < FIELD_BOX.y || p.y > FIELD_BOX.y + FIELD_BOX.h) {
        probe.style.display = "none";
        return;
      }
      const res = evalPoint(p.x, p.y, state.floor, cachedAPs);
      const rect = frame.getBoundingClientRect();
      probe.style.display = "block";
      probe.style.left = `${Math.min(rect.width - 210, Math.max(8, e.clientX - rect.left + 14))}px`;
      probe.style.top = `${Math.max(8, e.clientY - rect.top - 52)}px`;
      const spd = res.mbps >= 1000 ? `${(res.mbps / 1000).toFixed(1)} Gbps` : `${res.mbps} Mbps`;
      probe.innerHTML = `
        <div><span class="probe-db">${res.chosenRssi.toFixed(0)} dBm</span> · <strong>${spd}</strong> (${res.chosenAp ? res.chosenAp.code : "—"})</div>
        <div style="opacity:0.84">6G ${res.r6.toFixed(0)} · 5G ${res.r5.toFixed(0)} · 2.4G ${res.r24.toFixed(0)} dBm</div>
      `;
    });

    const endPan = e => {
      if (!isPanning) return;
      isPanning = false;
      frame.classList.remove("panning");
      try { frame.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    frame.addEventListener("pointerup", endPan);
    frame.addEventListener("pointercancel", endPan);
    frame.addEventListener("mouseleave", () => { probe.style.display = "none"; });

    // Mouse wheel & trackpad scroll/pinch zoom to cursor
    frame.addEventListener("wheel", e => {
      if (e.target.closest(".bottom-dock")) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.13 : 1 / 1.13;
      zoomAt(factor, e.clientX, e.clientY);
    }, { passive: false });

    // Two-finger touch pinch zoom
    frame.addEventListener("touchstart", e => {
      if (e.touches.length === 2) {
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });

    frame.addEventListener("touchmove", e => {
      if (e.touches.length === 2 && pinchDist) {
        e.preventDefault();
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        zoomAt(pinchDist / Math.max(1, d), midX, midY);
        pinchDist = d;
      }
    }, { passive: false });

    frame.addEventListener("touchend", () => { pinchDist = null; });

    // Keyboard zoom & reset (+ / - / 0)
    window.addEventListener("keydown", e => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key === "=" || e.key === "+") zoomAt(1 / 1.25);
      else if (e.key === "-" || e.key === "_") zoomAt(1.25);
      else if (e.key === "0") fitBox(state.floor === "second" ? VIEW_MAIN : VIEW_ALL);
    });

    window.addEventListener("resize", () => fitBox(state.vb));
  }

  mountVectorLayers();
  applyFloorVisibility();
  fitBox(VIEW_ALL);
  renderControls();
  wireEvents();
  updateAll();
})();
