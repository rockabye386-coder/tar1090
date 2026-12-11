// Custom map entities for tar1090: planes, drones, ground vehicles, and markers.
// Drawn on their own vector layer so live ADS-B aircraft tracking is left alone.
// Entities and their settings are stored in localStorage.
"use strict";

(function () {

const STORAGE_KEY = 'tar1090_custom_entities_v1';
const MAX_ENTITIES = 500;
const TRAIL_LIMIT = 180;

function svgWrap(inner) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' + inner + '</svg>';
}
function arm(x, y, width) {
    return '<line x1="32" y1="33" x2="' + x + '" y2="' + y + '" stroke="STROKE" stroke-width="' + (width || 2.3) + '" stroke-linecap="round"/>';
}
function rotor(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="FILL" fill-opacity="0.4" stroke="STROKE" stroke-width="1.6"/>'
        + '<path d="M' + (x - r + 1) + ' ' + y + 'h' + (2 * r - 2) + 'M' + x + ' ' + (y - r + 1) + 'v' + (2 * r - 2) + '" stroke="STROKE" stroke-width="0.9" fill="none"/>';
}
function droneSvg(points, r, body, extra, armWidth) {
    let s = '';
    for (let i = 0; i < points.length; i++)
        s += arm(points[i][0], points[i][1], armWidth);
    for (let i = 0; i < points.length; i++)
        s += rotor(points[i][0], points[i][1], r);
    s += body;
    s += extra || '';
    s += '<polygon points="32,3 36.5,11 27.5,11" fill="STROKE"/>';
    return svgWrap(s);
}

const CAR = svgWrap(
    '<path fill="FILL" stroke="STROKE" stroke-width="1.6" stroke-linejoin="round" d="M24 18c.4-6 3-9 8-9s7.6 3 8 9l2.2 8c.8 3 .6 5-.6 6.5V50c0 2.4-1.8 4-4 4H26.4c-2.2 0-4-1.6-4-4V32.5c-1.2-1.5-1.4-3.5-.6-6.5z"/>'
    + '<path fill="STROKE" fill-opacity="0.28" d="M26.5 17.5h11l1.6 6.2h-14.2z"/>'
    + '<path fill="STROKE" fill-opacity="0.18" d="M26 28h12v11H26z"/>'
    + '<rect x="20" y="30" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="40.8" y="30" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="20" y="42" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="40.8" y="42" width="3.2" height="7" rx="1" fill="STROKE"/>'
);
const TRUCK = svgWrap(
    '<path fill="FILL" stroke="STROKE" stroke-width="1.6" d="M22 10h20l3 8v6H19v-6z"/>'
    + '<path fill="STROKE" fill-opacity="0.3" d="M25 13h14v6H25z"/>'
    + '<path fill="FILL" stroke="STROKE" stroke-width="1.6" d="M16 24h32v24c0 2.2-1.8 4-4 4H20c-2.2 0-4-1.8-4-4z"/>'
    + '<rect x="13.5" y="30" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="47.3" y="30" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="13.5" y="42" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="47.3" y="42" width="3.2" height="7" rx="1" fill="STROKE"/>'
);
const EMERGENCY = svgWrap(
    '<path fill="FILL" stroke="STROKE" stroke-width="1.6" stroke-linejoin="round" d="M24 18c.4-6 3-9 8-9s7.6 3 8 9l2.2 8c.8 3 .6 5-.6 6.5V50c0 2.4-1.8 4-4 4H26.4c-2.2 0-4-1.6-4-4V32.5c-1.2-1.5-1.4-3.5-.6-6.5z"/>'
    + '<path fill="STROKE" fill-opacity="0.28" d="M26.5 17.5h11l1.6 6.2h-14.2z"/>'
    + '<rect x="26" y="22.2" width="6" height="3.4" fill="#dc2626"/>'
    + '<rect x="32" y="22.2" width="6" height="3.4" fill="#2563eb"/>'
    + '<rect x="20" y="32" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="40.8" y="32" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="20" y="43" width="3.2" height="7" rx="1" fill="STROKE"/>'
    + '<rect x="40.8" y="43" width="3.2" height="7" rx="1" fill="STROKE"/>'
);
const BOAT = svgWrap(
    '<path fill="FILL" stroke="STROKE" stroke-width="1.6" stroke-linejoin="round" d="M32 6l13 18 2 10c1 12-6 22-15 24-9-2-16-12-15-24l2-10z"/>'
    + '<path fill="STROKE" fill-opacity="0.22" d="M26 28h12v12H26z"/>'
    + '<path d="M32 8v14" stroke="STROKE" stroke-width="1.3" fill="none"/>'
);
const BALLOON = svgWrap(
    '<ellipse cx="32" cy="24" rx="16" ry="18" fill="FILL" stroke="STROKE" stroke-width="1.6"/>'
    + '<path d="M20 28c3 8 6 10 12 10s9-2 12-10" fill="FILL" stroke="STROKE" stroke-width="1.2"/>'
    + '<path d="M27 38l-6 10M37 38l6 10" stroke="STROKE" stroke-width="1.2" fill="none"/>'
    + '<path d="M28 48h8l-1.2 6h-5.6z" fill="STROKE"/>'
);
const MARKER = svgWrap(
    '<path fill="FILL" stroke="STROKE" stroke-width="1.8" stroke-linejoin="round" d="M32 58C32 58 16 40 16 28 16 16 23 8 32 8s16 8 16 20C48 40 32 58 32 58z"/>'
    + '<circle cx="32" cy="26" r="5.5" fill="STROKE"/>'
);

const PRESET_LIST = [
    { id: 'airliner', label: 'Airliner', category: 'plane', group: 'Planes', color: '#1d4ed8', alt: 35000, speed: 450, reuse: 'airliner', iconScale: 1 },
    { id: 'jet', label: 'Private jet', category: 'plane', group: 'Planes', color: '#6d28d9', alt: 41000, speed: 430, reuse: 'heavy_2e', iconScale: 1 },
    { id: 'light', label: 'Light aircraft', category: 'plane', group: 'Planes', color: '#15803d', alt: 3500, speed: 110, reuse: 'cessna', iconScale: 1 },
    { id: 'fighter', label: 'Fighter', category: 'plane', group: 'Planes', color: '#374151', alt: 20000, speed: 480, reuse: 'hi_perf', iconScale: 1 },
    { id: 'helicopter', label: 'Helicopter', category: 'plane', group: 'Planes', color: '#b45309', alt: 1500, speed: 120, reuse: 'helicopter', iconScale: 1 },
    { id: 'mavic', label: 'DJI Mavic', category: 'drone', group: 'Drones', color: '#111827', alt: 200, speed: 30, iconScale: 0.55,
        svg: droneSvg([[18, 16], [46, 16], [17, 48], [47, 48]], 6.2, '<rect x="26" y="24" width="12" height="18" rx="5" fill="FILL" stroke="STROKE" stroke-width="1.6"/>', '<rect x="29" y="19" width="6" height="5" rx="1" fill="STROKE"/>') },
    { id: 'mini', label: 'DJI Mini', category: 'drone', group: 'Drones', color: '#d1d5db', alt: 120, speed: 22, iconScale: 0.48,
        svg: droneSvg([[23, 20], [41, 20], [22, 46], [42, 46]], 4.2, '<rect x="28" y="27" width="8" height="13" rx="4" fill="FILL" stroke="STROKE" stroke-width="1.4"/>', '<rect x="30" y="23" width="4" height="4" rx="1" fill="STROKE"/>', 1.7) },
    { id: 'phantom', label: 'DJI Phantom', category: 'drone', group: 'Drones', color: '#f8fafc', alt: 250, speed: 28, iconScale: 0.58,
        svg: droneSvg([[16, 16], [48, 16], [16, 50], [48, 50]], 7, '<circle cx="32" cy="34" r="9" fill="FILL" stroke="STROKE" stroke-width="1.7"/>', '<rect x="28" y="21" width="8" height="5" rx="1" fill="STROKE"/><line x1="23" y1="40" x2="23" y2="54" stroke="STROKE" stroke-width="1.5"/><line x1="41" y1="40" x2="41" y2="54" stroke="STROKE" stroke-width="1.5"/>') },
    { id: 'matrice', label: 'DJI Matrice', category: 'drone', group: 'Drones', color: '#0f172a', alt: 300, speed: 35, iconScale: 0.66,
        svg: droneSvg([[10, 12], [54, 12], [10, 52], [54, 52]], 5.6, '<rect x="25" y="22" width="14" height="22" rx="2" fill="FILL" stroke="STROKE" stroke-width="1.7"/>', '<rect x="27" y="13" width="10" height="8" rx="1" fill="STROKE"/>', 3) },
    { id: 'fpv', label: 'DJI FPV', category: 'drone', group: 'Drones', color: '#dc2626', alt: 80, speed: 70, iconScale: 0.55,
        svg: droneSvg([[16, 16], [48, 16], [16, 48], [48, 48]], 8.2, '<polygon points="32,24 40,34 32,44 24,34" fill="FILL" stroke="STROKE" stroke-width="1.5"/>', '', 2.8) },
    { id: 'quad', label: 'Quadcopter', category: 'drone', group: 'Drones', color: '#0891b2', alt: 200, speed: 25, iconScale: 0.55,
        svg: droneSvg([[14, 14], [50, 14], [14, 50], [50, 50]], 6.5, '<circle cx="32" cy="33" r="6" fill="FILL" stroke="STROKE" stroke-width="1.6"/>') },
    { id: 'uav', label: 'Fixed-wing UAV', category: 'drone', group: 'Drones', color: '#0f766e', alt: 800, speed: 60, reuse: 'uav', iconScale: 1 },
    { id: 'car', label: 'Car', category: 'ground', group: 'Ground', color: '#b91c1c', alt: 0, speed: 30, iconScale: 0.52, svg: CAR },
    { id: 'truck', label: 'Truck / SUV', category: 'ground', group: 'Ground', color: '#1e3a5f', alt: 0, speed: 28, iconScale: 0.55, svg: TRUCK },
    { id: 'emergency', label: 'Emergency', category: 'ground', group: 'Ground', color: '#1d4ed8', alt: 0, speed: 35, iconScale: 0.52, svg: EMERGENCY },
    { id: 'boat', label: 'Boat / ship', category: 'ground', group: 'Ground', color: '#1e4e79', alt: 0, speed: 15, iconScale: 0.55, svg: BOAT },
    { id: 'balloon', label: 'Hot air balloon', category: 'other', group: 'Other', color: '#e11d48', alt: 3000, speed: 8, iconScale: 0.58, svg: BALLOON, noRotate: true },
    { id: 'marker', label: 'Waypoint', category: 'other', group: 'Other', color: '#ea580c', alt: 0, speed: 0, iconScale: 0.5, svg: MARKER, noRotate: true, anchor: [0.5, 0.906] },
];

const PRESETS = {};
for (let i = 0; i < PRESET_LIST.length; i++)
    PRESETS[PRESET_LIST[i].id] = PRESET_LIST[i];

const CATEGORIES = [
    { id: 'plane', label: 'Plane' },
    { id: 'drone', label: 'Drone' },
    { id: 'ground', label: 'Ground' },
    { id: 'other', label: 'Other' },
];

let entities = [];
let records = {};
let uriCache = {};
let attached = false;
let map = null;
let ceSource = null;
let trailSource = null;
let ceLayer = null;
let trailLayer = null;
let translate = null;
let dragging = false;
let dragId = null;
let mode = null;
let currentPresetId = 'airliner';
let selectedId = null;
let followId = null;
let popupId = null;
let panelOpen = false;
let filling = false;
let lastTick = 0;
let saveTimer = null;
let motionSaveAt = 0;
let keepPlacing = false;
let timer = null;

let panel, statusEl, listEl, editorEl, chipBox;
let placeBtn, moveBtn, wpBtn, followBtns;
let nameInput, catSelect, presetSelect, colorInput, strokeInput, scaleInput, scaleReadout;
let labelInput, showLabelInput, latInput, lonInput, hdgRange, hdgNum, altInput, spdInput;
let altLabel, spdLabel, notesInput, motionInput, trailInput, wpInput;
let searchInput, filterSelect, manualLat, manualLon, keepInput;
let popup, popupTitle, popupMeta, popupNotes;

function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls)
        n.className = cls;
    if (text != null)
        n.textContent = text;
    return n;
}
function button(label, cls, fn) {
    const b = el('button', 'ce-btn' + (cls ? ' ' + cls : ''), label);
    b.type = 'button';
    if (fn)
        b.addEventListener('click', fn);
    return b;
}
function field(labelText, node, span) {
    const wrap = el('label', 'ce-field' + (span ? ' ce-span2' : ''));
    wrap.appendChild(el('span', null, labelText));
    wrap.appendChild(node);
    return wrap;
}
function clip(s, n) {
    if (s == null)
        return '';
    return String(s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
}
function clampNum(v, lo, hi, fallback) {
    const n = typeof v === 'number' ? v : parseFloat(v);
    if (!isFinite(n))
        return fallback;
    return Math.max(lo, Math.min(hi, n));
}
function validColor(c) {
    return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c.toLowerCase() : null;
}
function autoStroke(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    return l > 150 ? '#1a1a1a' : '#f7f7f7';
}
function normHdg(h) {
    const n = parseFloat(h);
    if (!isFinite(n))
        return 0;
    return ((n % 360) + 360) % 360;
}
function wrapLon(lon) {
    let x = lon;
    while (x > 180) x -= 360;
    while (x < -180) x += 360;
    return x;
}
function newId() {
    return 'ce_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function byId(id) {
    for (let i = 0; i < entities.length; i++) {
        if (entities[i].id === id)
            return entities[i];
    }
    return null;
}
function unitSpec() {
    const u = (typeof DisplayUnits === 'undefined') ? 'nautical' : DisplayUnits;
    if (u === 'metric')
        return { alt: 'm', spd: 'km/h', altToFt: 3.280839895, spdToKt: 0.539956803 };
    if (u === 'imperial')
        return { alt: 'ft', spd: 'mph', altToFt: 1, spdToKt: 0.868976242 };
    return { alt: 'ft', spd: 'kt', altToFt: 1, spdToKt: 1 };
}
function uiScale() {
    return (typeof globalScale === 'number' && globalScale > 0) ? globalScale : 1;
}
function presetOf(ent) {
    return PRESETS[ent.preset] || PRESETS.marker;
}
function noRotate(preset) {
    if (preset.noRotate)
        return true;
    if (preset.reuse && typeof shapes !== 'undefined' && shapes[preset.reuse] && shapes[preset.reuse].noRotate)
        return true;
    return false;
}

function distNm(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180;
    const p1 = lat1 * r, p2 = lat2 * r;
    const dphi = (lat2 - lat1) * r;
    const dl = (lon2 - lon1) * r;
    const a = Math.sin(dphi / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 3440.065 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function bearingDeg(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180;
    const p1 = lat1 * r, p2 = lat2 * r;
    const dl = (lon2 - lon1) * r;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function normalizeWaypoint(raw) {
    if (!raw)
        return null;
    const lat = parseFloat(raw.lat != null ? raw.lat : raw[0]);
    const lon = parseFloat(raw.lon != null ? raw.lon : raw[1]);
    if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
        return null;
    return { lat: lat, lon: lon };
}
function normalize(raw) {
    const presetId = (raw && PRESETS[raw.preset]) ? raw.preset : 'marker';
    const p = PRESETS[presetId];
    const color = validColor(raw && raw.color) || p.color;
    const wps = [];
    const srcWp = raw && Array.isArray(raw.waypoints) ? raw.waypoints : [];
    for (let i = 0; i < srcWp.length && wps.length < 100; i++) {
        const w = normalizeWaypoint(srcWp[i]);
        if (w)
            wps.push(w);
    }
    const trail = [];
    const srcTrail = raw && Array.isArray(raw.trail) ? raw.trail : [];
    const slice = srcTrail.slice(-TRAIL_LIMIT);
    for (let i = 0; i < slice.length; i++) {
        const pair = slice[i];
        if (!pair || pair.length < 2)
            continue;
        const lon = parseFloat(pair[0]);
        const lat = parseFloat(pair[1]);
        if (isFinite(lat) && isFinite(lon))
            trail.push([lon, lat]);
    }
    return {
        id: clip(raw && raw.id, 48) || newId(),
        name: clip(raw && raw.name, 80) || p.label,
        category: (raw && CATEGORIES.some(function (c) { return c.id === raw.category; })) ? raw.category : p.category,
        preset: presetId,
        color: color,
        stroke: validColor(raw && raw.stroke) || autoStroke(color),
        scale: clampNum(raw && raw.scale, 0.3, 4, 1),
        label: clip(raw && raw.label, 80),
        showLabel: !(raw && raw.showLabel === false),
        lat: clampNum(raw && raw.lat, -85, 85, 0),
        lon: wrapLon(clampNum(raw && raw.lon, -180, 180, 0)),
        heading: normHdg(raw && raw.heading),
        altitude: clampNum(raw && raw.altitude, -2000, 100000, p.alt),
        speed: clampNum(raw && raw.speed, 0, 5000, p.speed),
        notes: clip(raw && raw.notes, 500),
        visible: !(raw && raw.visible === false),
        motion: !!(raw && raw.motion),
        trailOn: !!(raw && raw.trailOn),
        waypoints: wps,
        waypointIndex: Math.max(0, parseInt(raw && raw.waypointIndex, 10) || 0),
        trail: trail,
    };
}

function loadStored() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw)
            return;
        const data = JSON.parse(raw);
        const list = Array.isArray(data) ? data : (data && Array.isArray(data.entities) ? data.entities : null);
        if (!list)
            return;
        const seen = {};
        entities = [];
        for (let i = 0; i < list.length && entities.length < MAX_ENTITIES; i++) {
            const ent = normalize(list[i]);
            if (seen[ent.id])
                ent.id = newId();
            seen[ent.id] = true;
            entities.push(ent);
        }
    } catch (e) {
        entities = [];
        setStatus('Saved custom objects could not be read. Starting empty.');
    }
}
function persist() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entities: entities }));
    } catch (e) {
        setStatus('Could not save custom objects in this browser.');
    }
}
function scheduleSave() {
    if (saveTimer)
        clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
        saveTimer = null;
        persist();
    }, 150);
}

function mapCenter() {
    if (!map)
        return { lat: 0, lon: 0 };
    try {
        const c = map.getView().getCenter();
        if (!c)
            return { lat: 0, lon: 0 };
        const ll = ol.proj.toLonLat(c);
        return { lon: wrapLon(ll[0]), lat: clampNum(ll[1], -85, 85, 0) };
    } catch (e) {
        return { lat: 0, lon: 0 };
    }
}

function iconSrc(preset, fill, stroke) {
    const key = preset.id + '|' + fill + '|' + stroke;
    if (uriCache[key])
        return uriCache[key];
    let uri;
    if (preset.reuse && typeof shapes !== 'undefined' && shapes[preset.reuse] && typeof svgShapeToURI === 'function') {
        const sw = (typeof outlineWidth === 'number') ? outlineWidth : 0.9;
        uri = svgShapeToURI(shapes[preset.reuse], fill, stroke, sw);
    } else {
        const svg = (preset.svg || MARKER).split('FILL').join(fill).split('STROKE').join(stroke);
        uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    uriCache[key] = uri;
    return uri;
}
function iconScaleFor(ent) {
    return (presetOf(ent).iconScale || 1) * (ent.scale || 1) * uiScale();
}
function labelColors() {
    let dark = false;
    try {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--BGCOLOR1').trim();
        if (bg.charAt(0) === '#' && bg.length >= 7)
            dark = parseInt(bg.slice(1, 3), 16) < 80;
    } catch (e) { /* keep light label colors */ }
    if (dark)
        return { fill: '#f4f4f4', stroke: '#111111', bg: 'rgba(20,20,20,0.78)' };
    return { fill: '#102027', stroke: '#ffffff', bg: 'rgba(255,255,255,0.84)' };
}

function removeRec(id) {
    const rec = records[id];
    if (!rec)
        return;
    if (ceSource)
        ceSource.removeFeature(rec.feature);
    if (trailSource)
        trailSource.removeFeature(rec.trail);
    delete records[id];
}
function syncOne(ent) {
    if (!ceSource)
        return;
    if (!ent.visible) {
        removeRec(ent.id);
        return;
    }
    const coord = ol.proj.fromLonLat([ent.lon, ent.lat]);
    let rec = records[ent.id];
    if (!rec) {
        rec = records[ent.id] = {
            feature: new ol.Feature({ geometry: new ol.geom.Point(coord) }),
            trail: new ol.Feature({ geometry: new ol.geom.LineString([]) }),
        };
        rec.feature.set('ceId', ent.id, true);
        ceSource.addFeature(rec.feature);
        trailSource.addFeature(rec.trail);
    } else if (!(dragging && dragId === ent.id)) {
        rec.feature.getGeometry().setCoordinates(coord);
    }
    const preset = presetOf(ent);
    const imgKey = ent.preset + '|' + ent.color + '|' + ent.stroke;
    if (rec.imgKey !== imgKey) {
        rec.image = new ol.style.Icon({
            src: iconSrc(preset, ent.color, ent.stroke),
            anchor: preset.anchor || [0.5, 0.5],
            anchorXUnits: 'fraction',
            anchorYUnits: 'fraction',
            rotateWithView: !noRotate(preset),
        });
        rec.imgKey = imgKey;
        rec.styleKey = '';
    }
    rec.image.setScale(iconScaleFor(ent));
    rec.image.setRotation(noRotate(preset) ? 0 : ent.heading * Math.PI / 180);
    const shown = ent.showLabel ? (ent.label || ent.name || '') : '';
    const selected = ent.id === selectedId;
    const colors = labelColors();
    const styleKey = imgKey + '|' + shown + '|' + ent.scale + '|' + (selected ? '1' : '0') + '|' + colors.fill + '|' + uiScale();
    if (rec.styleKey !== styleKey) {
        const styles = [];
        if (selected) {
            styles.push(new ol.style.Style({
                image: new ol.style.Circle({
                    radius: Math.min(28, 16 * ent.scale * uiScale()),
                    stroke: new ol.style.Stroke({ color: '#f5c518', width: 2 }),
                    fill: new ol.style.Fill({ color: 'rgba(245,197,24,0.16)' }),
                }),
                zIndex: 2,
            }));
        }
        let text;
        if (shown) {
            text = new ol.style.Text({
                text: shown,
                font: '600 12px "Helvetica Neue", Helvetica, sans-serif',
                offsetX: 14,
                offsetY: -12,
                textAlign: 'left',
                fill: new ol.style.Fill({ color: colors.fill }),
                stroke: new ol.style.Stroke({ color: colors.stroke, width: 3 }),
                backgroundFill: new ol.style.Fill({ color: colors.bg }),
                padding: [1, 4, 1, 4],
            });
        }
        styles.push(new ol.style.Style({
            image: rec.image,
            text: text,
            zIndex: selected ? 5 : 1,
        }));
        rec.feature.setStyle(styles);
        rec.styleKey = styleKey;
    } else {
        rec.feature.changed();
    }
    const pts = (ent.trailOn && ent.trail && ent.trail.length > 1)
        ? ent.trail.map(function (p) { return ol.proj.fromLonLat(p); })
        : [];
    rec.trail.getGeometry().setCoordinates(pts);
    if (pts.length > 1) {
        rec.trail.setStyle(new ol.style.Style({
            stroke: new ol.style.Stroke({ color: ent.color, width: 2 }),
        }));
    } else {
        rec.trail.setStyle(null);
    }
}
function syncAll() {
    const alive = {};
    for (let i = 0; i < entities.length; i++) {
        alive[entities[i].id] = true;
        syncOne(entities[i]);
    }
    for (const id in records) {
        if (!alive[id])
            removeRec(id);
    }
}

function pushTrail(ent) {
    if (!ent.trailOn)
        return;
    if (!ent.trail)
        ent.trail = [];
    const last = ent.trail[ent.trail.length - 1];
    if (last && distNm(last[1], last[0], ent.lat, ent.lon) < 0.015)
        return;
    ent.trail.push([ent.lon, ent.lat]);
    if (ent.trail.length > TRAIL_LIMIT)
        ent.trail.splice(0, ent.trail.length - TRAIL_LIMIT);
}
function stepMotion(ent, dt) {
    if (!ent.motion || !(ent.speed > 0))
        return false;
    let hdg = ent.heading;
    if (ent.waypoints && ent.waypoints.length >= 1) {
        const wp = ent.waypoints[ent.waypointIndex % ent.waypoints.length];
        const dist = distNm(ent.lat, ent.lon, wp.lat, wp.lon);
        hdg = bearingDeg(ent.lat, ent.lon, wp.lat, wp.lon);
        ent.heading = hdg;
        const stepNm = ent.speed * (dt / 3600);
        if (dist < Math.max(0.04, stepNm))
            ent.waypointIndex = (ent.waypointIndex + 1) % ent.waypoints.length;
    }
    const nm = ent.speed * (dt / 3600);
    const rad = hdg * Math.PI / 180;
    const dLat = (nm * Math.cos(rad)) / 60;
    const cosLat = Math.cos(ent.lat * Math.PI / 180);
    const dLon = (nm * Math.sin(rad)) / (60 * Math.max(0.2, Math.abs(cosLat)));
    ent.lat = clampNum(ent.lat + dLat, -85, 85, ent.lat);
    ent.lon = wrapLon(ent.lon + dLon);
    pushTrail(ent);
    return true;
}

function metaText(ent) {
    const u = unitSpec();
    const alt = Math.round(ent.altitude / u.altToFt) + ' ' + u.alt;
    const spd = Math.round(ent.speed / u.spdToKt) + ' ' + u.spd;
    const bits = [presetOf(ent).label, Math.round(ent.heading) + '\u00b0', alt, spd];
    if (!ent.visible)
        bits.push('hidden');
    if (ent.motion)
        bits.push('moving');
    return bits.join(' \u00b7 ');
}
function setStatus(msg) {
    if (statusEl)
        statusEl.textContent = msg || '';
}

function createEntity(presetId, lat, lon) {
    if (entities.length >= MAX_ENTITIES) {
        setStatus('Limit of ' + MAX_ENTITIES + ' custom objects reached.');
        return null;
    }
    const p = PRESETS[presetId] || PRESETS.marker;
    const same = entities.filter(function (e) { return e.preset === p.id; }).length + 1;
    const ent = normalize({
        preset: p.id,
        name: p.label + ' ' + same,
        category: p.category,
        color: p.color,
        stroke: autoStroke(p.color),
        lat: lat,
        lon: lon,
        altitude: p.alt,
        speed: p.speed,
        heading: 0,
        showLabel: true,
        visible: true,
    });
    ent.id = newId();
    entities.unshift(ent);
    syncOne(ent);
    persist();
    return ent;
}
function removeEntity(id) {
    const ent = byId(id);
    if (!ent)
        return;
    entities = entities.filter(function (e) { return e.id !== id; });
    removeRec(id);
    if (selectedId === id)
        select(null);
    if (followId === id)
        followId = null;
    if (popupId === id)
        hidePopup();
    persist();
    renderList();
    setStatus('Deleted ' + (ent.name || 'object') + '.');
}
function duplicateEntity(id) {
    const ent = byId(id);
    if (!ent || !map)
        return;
    const src = ol.proj.fromLonLat([ent.lon, ent.lat]);
    const res = map.getView().getResolution() || 80;
    const ll = ol.proj.toLonLat([src[0] + 40 * res, src[1] - 28 * res]);
    const copy = normalize(JSON.parse(JSON.stringify(ent)));
    copy.id = newId();
    copy.name = clip(ent.name + ' copy', 80);
    copy.lat = clampNum(ll[1], -85, 85, ent.lat);
    copy.lon = wrapLon(ll[0]);
    copy.trail = [];
    entities.unshift(copy);
    syncOne(copy);
    persist();
    renderList();
    select(copy.id);
    setStatus('Duplicated ' + ent.name + '.');
}
function moveEntity(id, lat, lon) {
    const ent = byId(id);
    if (!ent)
        return;
    ent.lat = clampNum(lat, -85, 85, ent.lat);
    ent.lon = wrapLon(lon);
    pushTrail(ent);
    syncOne(ent);
    if (selectedId === id)
        fillCoords(ent);
    patchRow(ent);
    scheduleSave();
}
function centerOn(ent) {
    if (!map || !ent)
        return;
    const view = map.getView();
    const center = ol.proj.fromLonLat([ent.lon, ent.lat]);
    const zoom = view.getZoom();
    if (zoom != null && zoom < 9)
        view.animate({ center: center, zoom: 10, duration: 280 });
    else
        view.animate({ center: center, duration: 220 });
}
function setFollow(id) {
    followId = id || null;
    refreshFollowLabels();
    const ent = byId(followId);
    setStatus(ent ? ('Following ' + ent.name + '.') : '');
    if (ent)
        centerOn(ent);
}
function toggleFollow(id) {
    if (!id)
        return;
    if (followId === id)
        setFollow(null);
    else
        setFollow(id);
}

function setMode(next) {
    mode = next;
    if (map) {
        const vp = map.getViewport();
        if (vp)
            vp.style.cursor = mode ? 'crosshair' : '';
    }
    if (placeBtn)
        placeBtn.classList.toggle('active', mode === 'place');
    if (moveBtn)
        moveBtn.classList.toggle('active', mode === 'reposition');
    if (wpBtn)
        wpBtn.classList.toggle('active', mode === 'addwp');
    if (translate)
        translate.setActive(!mode);
}
function setPreset(id) {
    if (!PRESETS[id])
        id = 'marker';
    currentPresetId = id;
    if (chipBox) {
        const chips = chipBox.querySelectorAll('.ce-chip');
        for (let i = 0; i < chips.length; i++)
            chips[i].classList.toggle('active', chips[i].dataset.preset === id);
    }
}

function pick(evt) {
    if (!map || !ceLayer || !ceLayer.getVisible())
        return null;
    const feats = map.getFeaturesAtPixel(evt.pixel, {
        layerFilter: function (layer) { return layer === ceLayer; },
        hitTolerance: 12,
    });
    if (!feats || !feats.length)
        return null;
    return byId(feats[0].get('ceId'));
}
function onMapClick(evt) {
    if (!attached || !evt || !evt.coordinate)
        return false;
    let ll;
    try {
        ll = ol.proj.toLonLat(evt.coordinate);
    } catch (e) {
        return false;
    }
    const lat = clampNum(ll[1], -85, 85, 0);
    const lon = wrapLon(ll[0]);
    if (evt.type === 'click' && mode === 'place') {
        const ent = createEntity(currentPresetId, lat, lon);
        if (ent) {
            renderList();
            select(ent.id);
            setStatus('Placed ' + ent.name + '.');
            if (!keepPlacing)
                setMode(null);
        }
        return true;
    }
    if (evt.type === 'click' && mode === 'reposition' && selectedId) {
        moveEntity(selectedId, lat, lon);
        setMode(null);
        setStatus('Moved ' + (byId(selectedId) ? byId(selectedId).name : 'object') + '.');
        return true;
    }
    if (evt.type === 'click' && mode === 'addwp' && selectedId) {
        const ent = byId(selectedId);
        if (ent) {
            ent.waypoints.push({ lat: lat, lon: lon });
            if (wpInput && document.activeElement !== wpInput)
                wpInput.value = waypointsText(ent);
            scheduleSave();
            setStatus('Waypoint ' + ent.waypoints.length + ' added. Click again or press Esc.');
        }
        return true;
    }
    const hit = pick(evt);
    if (hit) {
        select(hit.id);
        showPopup(hit, evt.pixel);
        if (evt.type === 'dblclick')
            setFollow(hit.id);
        return true;
    }
    if (evt.type === 'click')
        hidePopup();
    return false;
}

function showPopup(ent, pixel) {
    if (!popup || !ent)
        return;
    popupId = ent.id;
    popupTitle.textContent = ent.name || 'Unnamed';
    popupMeta.textContent = metaText(ent) + '\n' + ent.lat.toFixed(5) + ', ' + ent.lon.toFixed(5);
    popupNotes.textContent = ent.notes || '';
    popupNotes.style.display = ent.notes ? '' : 'none';
    refreshFollowLabels();
    const host = document.getElementById('map_container');
    const maxL = host ? host.clientWidth - 240 : 800;
    const maxT = host ? host.clientHeight - 170 : 600;
    const x = pixel ? pixel[0] + 14 : 20;
    const y = pixel ? pixel[1] - 8 : 20;
    popup.style.left = Math.max(8, Math.min(x, maxL)) + 'px';
    popup.style.top = Math.max(8, Math.min(y, maxT)) + 'px';
    popup.classList.remove('hidden');
}
function hidePopup() {
    popupId = null;
    if (popup)
        popup.classList.add('hidden');
}
function refreshPopup() {
    if (!popupId)
        return;
    const ent = byId(popupId);
    if (!ent) {
        hidePopup();
        return;
    }
    popupTitle.textContent = ent.name || 'Unnamed';
    popupMeta.textContent = metaText(ent) + '\n' + ent.lat.toFixed(5) + ', ' + ent.lon.toFixed(5);
}

function waypointsText(ent) {
    return (ent.waypoints || []).map(function (w) {
        return w.lat.toFixed(5) + ', ' + w.lon.toFixed(5);
    }).join('\n');
}
function parseWaypoints(text) {
    const out = [];
    const lines = String(text || '').split(/\n+/);
    for (let i = 0; i < lines.length && out.length < 100; i++) {
        const m = lines[i].trim().match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
        if (!m)
            continue;
        const lat = parseFloat(m[1]);
        const lon = parseFloat(m[2]);
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180)
            out.push({ lat: lat, lon: lon });
    }
    return out;
}

function softMotionFields(ent) {
    if (!latInput || !ent)
        return;
    filling = true;
    if (document.activeElement !== latInput)
        latInput.value = ent.lat.toFixed(5);
    if (document.activeElement !== lonInput)
        lonInput.value = ent.lon.toFixed(5);
    if (document.activeElement !== hdgNum)
        hdgNum.value = String(Math.round(ent.heading));
    if (document.activeElement !== hdgRange)
        hdgRange.value = String(Math.round(ent.heading));
    filling = false;
}
function fillCoords(ent) {
    if (!latInput)
        return;
    filling = true;
    if (document.activeElement !== latInput)
        latInput.value = ent.lat.toFixed(5);
    if (document.activeElement !== lonInput)
        lonInput.value = ent.lon.toFixed(5);
    filling = false;
}
function fillEditor(ent) {
    if (!editorEl)
        return;
    filling = true;
    editorEl.classList.toggle('hidden', !ent);
    if (!ent) {
        filling = false;
        return;
    }
    nameInput.value = ent.name;
    catSelect.value = ent.category;
    presetSelect.value = ent.preset;
    colorInput.value = ent.color;
    strokeInput.value = ent.stroke;
    scaleInput.value = String(ent.scale);
    scaleReadout.textContent = Number(ent.scale).toFixed(1) + '\u00d7';
    labelInput.value = ent.label || '';
    showLabelInput.checked = !!ent.showLabel;
    latInput.value = ent.lat.toFixed(5);
    lonInput.value = ent.lon.toFixed(5);
    hdgRange.value = String(Math.round(ent.heading));
    hdgNum.value = String(Math.round(ent.heading));
    const u = unitSpec();
    altLabel.textContent = 'Altitude (' + u.alt + ')';
    spdLabel.textContent = 'Speed (' + u.spd + ')';
    if (document.activeElement !== altInput)
        altInput.value = String(Math.round(ent.altitude / u.altToFt));
    if (document.activeElement !== spdInput)
        spdInput.value = String(Math.round(ent.speed / u.spdToKt));
    notesInput.value = ent.notes || '';
    motionInput.checked = !!ent.motion;
    trailInput.checked = !!ent.trailOn;
    if (document.activeElement !== wpInput)
        wpInput.value = waypointsText(ent);
    filling = false;
    refreshFollowLabels();
}
function readEditor() {
    if (filling)
        return;
    const ent = byId(selectedId);
    if (!ent)
        return;
    ent.name = clip(nameInput.value, 80);
    const cat = catSelect.value;
    if (CATEGORIES.some(function (c) { return c.id === cat; }))
        ent.category = cat;
    if (PRESETS[presetSelect.value])
        ent.preset = presetSelect.value;
    const color = validColor(colorInput.value);
    const stroke = validColor(strokeInput.value);
    if (color)
        ent.color = color;
    if (stroke)
        ent.stroke = stroke;
    ent.scale = clampNum(scaleInput.value, 0.3, 4, ent.scale);
    scaleReadout.textContent = ent.scale.toFixed(1) + '\u00d7';
    ent.label = clip(labelInput.value, 80);
    ent.showLabel = !!showLabelInput.checked;
    const lat = parseFloat(latInput.value);
    const lon = parseFloat(lonInput.value);
    if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        ent.lat = clampNum(lat, -85, 85, ent.lat);
        ent.lon = wrapLon(lon);
    }
    ent.heading = normHdg(document.activeElement === hdgNum ? hdgNum.value : hdgRange.value);
    if (document.activeElement !== hdgNum)
        hdgNum.value = String(Math.round(ent.heading));
    if (document.activeElement !== hdgRange)
        hdgRange.value = String(Math.round(ent.heading));
    const u = unitSpec();
    const alt = parseFloat(altInput.value);
    const spd = parseFloat(spdInput.value);
    if (isFinite(alt))
        ent.altitude = clampNum(alt * u.altToFt, -2000, 100000, ent.altitude);
    if (isFinite(spd))
        ent.speed = clampNum(spd * u.spdToKt, 0, 5000, ent.speed);
    ent.notes = clip(notesInput.value, 500);
    const wasTrail = ent.trailOn;
    ent.motion = !!motionInput.checked;
    ent.trailOn = !!trailInput.checked;
    if (ent.trailOn && !wasTrail)
        pushTrail(ent);
    ent.waypoints = parseWaypoints(wpInput.value);
    if (ent.waypointIndex >= ent.waypoints.length)
        ent.waypointIndex = 0;
    syncOne(ent);
    patchRow(ent);
    refreshPopup();
    scheduleSave();
}

function select(id) {
    const prev = selectedId;
    selectedId = id;
    const ent = byId(id);
    if (editorEl)
        editorEl.classList.toggle('hidden', !ent);
    if (ent)
        fillEditor(ent);
    if (prev && prev !== id) {
        const old = byId(prev);
        if (old)
            syncOne(old);
    }
    if (ent)
        syncOne(ent);
    markSelection();
    if (ent && listEl) {
        const row = listEl.querySelector('[data-id="' + ent.id + '"]');
        if (row && row.scrollIntoView)
            row.scrollIntoView({ block: 'nearest' });
    }
}
function markSelection() {
    if (!listEl)
        return;
    const rows = listEl.querySelectorAll('.ce-row');
    for (let i = 0; i < rows.length; i++)
        rows[i].classList.toggle('ce-selected', rows[i].dataset.id === selectedId);
}
function patchRow(ent) {
    if (!listEl)
        return;
    const row = listEl.querySelector('[data-id="' + ent.id + '"]');
    if (!row) {
        renderList();
        return;
    }
    const name = row.querySelector('.ce-name');
    const meta = row.querySelector('.ce-meta');
    const sw = row.querySelector('.ce-swatch');
    const eye = row.querySelector('[data-act="hide"]');
    if (name)
        name.textContent = ent.name || 'Unnamed';
    if (meta)
        meta.textContent = metaText(ent);
    if (sw) {
        sw.style.background = ent.color;
        sw.style.boxShadow = 'inset 0 0 0 1px ' + ent.stroke;
    }
    if (eye)
        eye.textContent = ent.visible ? 'Hide' : 'Show';
    row.classList.toggle('ce-selected', ent.id === selectedId);
}
function renderList() {
    if (!listEl)
        return;
    const scroll = listEl.scrollTop;
    listEl.textContent = '';
    const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const f = filterSelect ? filterSelect.value : 'all';
    let shown = 0;
    for (let i = 0; i < entities.length; i++) {
        const ent = entities[i];
        if (f === 'hidden') {
            if (ent.visible)
                continue;
        } else if (f !== 'all' && ent.category !== f) {
            continue;
        }
        if (q) {
            const hay = (ent.name + ' ' + ent.label + ' ' + ent.notes + ' ' + ent.preset + ' ' + ent.category).toLowerCase();
            if (hay.indexOf(q) === -1)
                continue;
        }
        shown++;
        listEl.appendChild(rowFor(ent));
    }
    if (!shown) {
        listEl.appendChild(el('div', 'ce-empty', entities.length
            ? 'Nothing matches that search.'
            : 'No custom objects yet. Pick a preset, then click the map or add one at the center.'));
    }
    listEl.scrollTop = scroll;
    const count = document.getElementById('ce-count');
    if (count)
        count.textContent = '(' + entities.length + ')';
    refreshFollowLabels();
}
function rowFor(ent) {
    const row = el('div', 'ce-row' + (ent.id === selectedId ? ' ce-selected' : ''));
    row.dataset.id = ent.id;
    const top = el('div', 'ce-row-top');
    const sw = el('span', 'ce-swatch');
    sw.style.background = ent.color;
    sw.style.boxShadow = 'inset 0 0 0 1px ' + ent.stroke;
    top.appendChild(sw);
    top.appendChild(el('div', 'ce-name', ent.name || 'Unnamed'));
    const eye = button(ent.visible ? 'Hide' : 'Show', 'alt tiny');
    eye.dataset.act = 'hide';
    top.appendChild(eye);
    row.appendChild(top);
    row.appendChild(el('div', 'ce-meta', metaText(ent)));
    const acts = el('div', 'ce-row-actions');
    ['edit', 'Edit', 'duplicate', 'Copy', 'center', 'Center', 'follow', followId === ent.id ? 'Unfollow' : 'Follow', 'delete', 'Delete'].forEach(function (item, idx, arr) {
        if (idx % 2)
            return;
        const b = button(arr[idx + 1], item === 'delete' ? 'danger tiny' : 'alt tiny');
        b.dataset.act = item;
        acts.appendChild(b);
    });
    row.appendChild(acts);
    row.addEventListener('click', function (ev) {
        const btn = ev.target.closest('button');
        if (!btn) {
            select(ent.id);
            const px = pixelFor(ent);
            showPopup(ent, px);
            return;
        }
        const act = btn.dataset.act;
        if (act === 'hide') {
            ent.visible = !ent.visible;
            syncOne(ent);
            patchRow(ent);
            scheduleSave();
        } else if (act === 'edit') {
            openPanel();
            select(ent.id);
        } else if (act === 'duplicate') {
            duplicateEntity(ent.id);
        } else if (act === 'center') {
            centerOn(ent);
        } else if (act === 'follow') {
            toggleFollow(ent.id);
            renderList();
        } else if (act === 'delete') {
            removeEntity(ent.id);
        }
    });
    return row;
}
function pixelFor(ent) {
    if (!map)
        return [24, 24];
    const px = map.getPixelFromCoordinate(ol.proj.fromLonLat([ent.lon, ent.lat]));
    return px || [24, 24];
}
function refreshFollowLabels() {
    if (followBtns) {
        for (let i = 0; i < followBtns.length; i++) {
            const b = followBtns[i];
            const id = b.id === 'ce-popup-follow' ? popupId : selectedId;
            b.textContent = (id && followId === id) ? 'Unfollow' : 'Follow';
        }
    }
    if (listEl) {
        const buttons = listEl.querySelectorAll('[data-act="follow"]');
        for (let i = 0; i < buttons.length; i++) {
            const row = buttons[i].closest('.ce-row');
            buttons[i].textContent = (row && followId && row.dataset.id === followId) ? 'Unfollow' : 'Follow';
        }
    }
}

function exportJson() {
    const payload = {
        type: 'tar1090-custom-entities',
        version: 1,
        exported: new Date().toISOString(),
        entities: entities,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'custom-entities.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    setStatus('Exported ' + entities.length + ' object' + (entities.length === 1 ? '' : 's') + '.');
}
function importData(data, replace) {
    const list = Array.isArray(data) ? data : (data && Array.isArray(data.entities) ? data.entities : null);
    if (!list) {
        setStatus('Import failed: expected a JSON array or { entities: [] }.');
        return;
    }
    if (replace) {
        for (let i = 0; i < entities.length; i++)
            removeRec(entities[i].id);
        entities = [];
        selectedId = null;
        followId = null;
        hidePopup();
    }
    const seen = {};
    for (let i = 0; i < entities.length; i++)
        seen[entities[i].id] = true;
    let added = 0;
    for (let i = 0; i < list.length; i++) {
        if (entities.length >= MAX_ENTITIES)
            break;
        const ent = normalize(list[i]);
        if (!ent.name)
            continue;
        if (seen[ent.id])
            ent.id = newId();
        seen[ent.id] = true;
        entities.push(ent);
        added++;
    }
    syncAll();
    persist();
    renderList();
    if (selectedId)
        fillEditor(byId(selectedId));
    else if (editorEl)
        editorEl.classList.add('hidden');
    setStatus('Imported ' + added + ' object' + (added === 1 ? '' : 's') + '.');
}

function seedManualCoords() {
    if (!manualLat || !manualLon)
        return;
    if (manualLat.value && manualLon.value)
        return;
    const c = mapCenter();
    manualLat.value = c.lat.toFixed(5);
    manualLon.value = c.lon.toFixed(5);
}
function openPanel() {
    if (!panelOpen)
        togglePanel();
}
function togglePanel() {
    if (!attached) {
        if (typeof OLMap !== 'undefined' && OLMap)
            attach(OLMap);
        else
            return;
    }
    panelOpen = !panelOpen;
    panel.classList.toggle('hidden', !panelOpen);
    const btn = document.getElementById('CE');
    if (btn)
        btn.classList.toggle('ce-on', panelOpen);
    if (panelOpen) {
        seedManualCoords();
        renderList();
        if (selectedId)
            fillEditor(byId(selectedId));
    }
}

function buildUi() {
    const host = document.getElementById('map_container');
    if (!host)
        return;

    panel = el('div', 'ce-panel hidden');
    panel.id = 'ce-panel';
    const head = el('div', 'ce-head');
    const titles = el('div');
    titles.appendChild(el('div', 'ce-title', 'Custom objects '));
    const count = el('span', null, '(0)');
    count.id = 'ce-count';
    titles.firstChild.appendChild(count);
    head.appendChild(titles);
    const closer = button('\u00d7', 'ce-close', function () { if (panelOpen) togglePanel(); });
    closer.className = 'ce-close';
    head.appendChild(closer);
    panel.appendChild(head);
    panel.appendChild(el('p', 'ce-sub', 'Planes, DJI drones, cars, and other markers. Drag an icon to move it. Saved in this browser.'));

    chipBox = el('div');
    let lastGroup = '';
    for (let i = 0; i < PRESET_LIST.length; i++) {
        const p = PRESET_LIST[i];
        if (p.group !== lastGroup) {
            chipBox.appendChild(el('div', 'ce-group-label', p.group));
            const wrap = el('div', 'ce-chips');
            wrap.dataset.group = p.group;
            chipBox.appendChild(wrap);
            lastGroup = p.group;
        }
        const chips = chipBox.querySelector('[data-group="' + p.group + '"]');
        const chip = button(p.label, 'ce-chip');
        chip.dataset.preset = p.id;
        chip.addEventListener('click', function () {
            setPreset(p.id);
            setMode('place');
            setStatus('Click the map to place a ' + p.label + '.');
        });
        chips.appendChild(chip);
    }
    panel.appendChild(chipBox);
    setPreset(currentPresetId);

    const acts = el('div', 'ce-actions');
    placeBtn = button('Click on map to place', '', function () {
        if (mode === 'place') {
            setMode(null);
            setStatus('');
        } else {
            setMode('place');
            setStatus('Click the map to place a ' + PRESETS[currentPresetId].label + '.');
        }
    });
    placeBtn.id = 'ce-place';
    const addCenter = button('Add at center', 'alt', function () {
        const c = mapCenter();
        const ent = createEntity(currentPresetId, c.lat, c.lon);
        if (!ent)
            return;
        renderList();
        select(ent.id);
        centerOn(ent);
        setStatus('Added ' + ent.name + ' at the map center.');
    });
    addCenter.id = 'ce-add-center';
    acts.appendChild(placeBtn);
    acts.appendChild(addCenter);
    panel.appendChild(acts);

    const keepWrap = el('label', 'ce-field ce-check');
    keepInput = document.createElement('input');
    keepInput.type = 'checkbox';
    keepInput.id = 'ce-keep';
    keepInput.addEventListener('change', function () { keepPlacing = keepInput.checked; });
    keepWrap.appendChild(keepInput);
    keepWrap.appendChild(el('span', null, 'Keep placing after each click'));
    panel.appendChild(keepWrap);

    const coord = el('div', 'ce-coord');
    manualLat = document.createElement('input');
    manualLat.type = 'number';
    manualLat.step = '0.00001';
    manualLat.placeholder = 'Latitude';
    manualLat.id = 'ce-lat-new';
    manualLon = document.createElement('input');
    manualLon.type = 'number';
    manualLon.step = '0.00001';
    manualLon.placeholder = 'Longitude';
    manualLon.id = 'ce-lon-new';
    const addCoord = button('Add', '', function () {
        const lat = parseFloat(manualLat.value);
        const lon = parseFloat(manualLon.value);
        if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            setStatus('Enter a latitude and longitude.');
            return;
        }
        const ent = createEntity(currentPresetId, lat, lon);
        if (!ent)
            return;
        renderList();
        select(ent.id);
        centerOn(ent);
        setStatus('Added ' + ent.name + '.');
    });
    addCoord.id = 'ce-coord-add';
    coord.appendChild(manualLat);
    coord.appendChild(manualLon);
    coord.appendChild(addCoord);
    panel.appendChild(coord);

    statusEl = el('div', 'ce-status');
    statusEl.id = 'ce-status';
    panel.appendChild(statusEl);

    editorEl = el('div', 'ce-editor hidden');
    editorEl.id = 'ce-editor';
    editorEl.appendChild(el('h3', null, 'Edit object'));
    const grid = el('div', 'ce-grid');

    nameInput = document.createElement('input');
    nameInput.id = 'ce-name';
    nameInput.maxLength = 80;
    grid.appendChild(field('Name / callsign', nameInput, true));

    catSelect = document.createElement('select');
    catSelect.id = 'ce-category';
    for (let i = 0; i < CATEGORIES.length; i++) {
        const o = document.createElement('option');
        o.value = CATEGORIES[i].id;
        o.textContent = CATEGORIES[i].label;
        catSelect.appendChild(o);
    }
    grid.appendChild(field('Category', catSelect));

    presetSelect = document.createElement('select');
    presetSelect.id = 'ce-preset';
    let og = null;
    let ogName = '';
    for (let i = 0; i < PRESET_LIST.length; i++) {
        const p = PRESET_LIST[i];
        if (p.group !== ogName) {
            og = document.createElement('optgroup');
            og.label = p.group;
            presetSelect.appendChild(og);
            ogName = p.group;
        }
        const o = document.createElement('option');
        o.value = p.id;
        o.textContent = p.label;
        og.appendChild(o);
    }
    grid.appendChild(field('Icon', presetSelect));

    colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.id = 'ce-color';
    grid.appendChild(field('Fill color', colorInput));
    strokeInput = document.createElement('input');
    strokeInput.type = 'color';
    strokeInput.id = 'ce-stroke';
    grid.appendChild(field('Stroke color', strokeInput));

    scaleInput = document.createElement('input');
    scaleInput.type = 'range';
    scaleInput.min = '0.4';
    scaleInput.max = '3';
    scaleInput.step = '0.1';
    scaleInput.id = 'ce-scale';
    scaleReadout = el('span', null, '1.0\u00d7');
    const scaleWrap = el('label', 'ce-field ce-span2');
    const scaleHead = el('span');
    scaleHead.appendChild(document.createTextNode('Size '));
    scaleHead.appendChild(scaleReadout);
    scaleWrap.appendChild(scaleHead);
    scaleWrap.appendChild(scaleInput);
    grid.appendChild(scaleWrap);

    labelInput = document.createElement('input');
    labelInput.id = 'ce-label';
    labelInput.maxLength = 80;
    grid.appendChild(field('Label text', labelInput));
    showLabelInput = document.createElement('input');
    showLabelInput.type = 'checkbox';
    showLabelInput.id = 'ce-show-label';
    const showWrap = el('label', 'ce-field ce-check');
    showWrap.appendChild(showLabelInput);
    showWrap.appendChild(el('span', null, 'Show label'));
    grid.appendChild(showWrap);

    latInput = document.createElement('input');
    latInput.type = 'number';
    latInput.step = '0.00001';
    latInput.id = 'ce-lat';
    lonInput = document.createElement('input');
    lonInput.type = 'number';
    lonInput.step = '0.00001';
    lonInput.id = 'ce-lon';
    grid.appendChild(field('Latitude', latInput));
    grid.appendChild(field('Longitude', lonInput));

    hdgRange = document.createElement('input');
    hdgRange.type = 'range';
    hdgRange.min = '0';
    hdgRange.max = '360';
    hdgRange.step = '1';
    hdgRange.id = 'ce-heading';
    hdgNum = document.createElement('input');
    hdgNum.type = 'number';
    hdgNum.min = '0';
    hdgNum.max = '360';
    hdgNum.step = '1';
    hdgNum.id = 'ce-heading-num';
    const hdgWrap = el('label', 'ce-field');
    hdgWrap.appendChild(el('span', null, 'Heading (0\u2013360\u00b0)'));
    hdgWrap.appendChild(hdgRange);
    const hdgNumWrap = el('label', 'ce-field');
    hdgNumWrap.appendChild(el('span', null, 'Heading value'));
    hdgNumWrap.appendChild(hdgNum);
    grid.appendChild(hdgWrap);
    grid.appendChild(hdgNumWrap);

    altInput = document.createElement('input');
    altInput.type = 'number';
    altInput.step = '10';
    altInput.id = 'ce-alt';
    spdInput = document.createElement('input');
    spdInput.type = 'number';
    spdInput.step = '1';
    spdInput.min = '0';
    spdInput.id = 'ce-speed';
    altLabel = el('span', null, 'Altitude (ft)');
    spdLabel = el('span', null, 'Speed (kt)');
    const altWrap = el('label', 'ce-field');
    altWrap.appendChild(altLabel);
    altWrap.appendChild(altInput);
    const spdWrap = el('label', 'ce-field');
    spdWrap.appendChild(spdLabel);
    spdWrap.appendChild(spdInput);
    grid.appendChild(altWrap);
    grid.appendChild(spdWrap);

    notesInput = document.createElement('textarea');
    notesInput.id = 'ce-notes';
    notesInput.rows = 2;
    notesInput.maxLength = 500;
    grid.appendChild(field('Notes', notesInput, true));

    motionInput = document.createElement('input');
    motionInput.type = 'checkbox';
    motionInput.id = 'ce-motion';
    trailInput = document.createElement('input');
    trailInput.type = 'checkbox';
    trailInput.id = 'ce-trail';
    const motionWrap = el('label', 'ce-field ce-check');
    motionWrap.appendChild(motionInput);
    motionWrap.appendChild(el('span', null, 'Simulated motion'));
    const trailWrap = el('label', 'ce-field ce-check');
    trailWrap.appendChild(trailInput);
    trailWrap.appendChild(el('span', null, 'Show trail'));
    grid.appendChild(motionWrap);
    grid.appendChild(trailWrap);

    wpInput = document.createElement('textarea');
    wpInput.id = 'ce-waypoints';
    wpInput.rows = 3;
    wpInput.placeholder = 'lat, lon';
    grid.appendChild(field('Waypoint path (lat, lon per line)', wpInput, true));
    editorEl.appendChild(grid);

    const editActs = el('div', 'ce-actions');
    moveBtn = button('Click map to move', 'alt', function () {
        if (!selectedId)
            return;
        if (mode === 'reposition')
            setMode(null);
        else {
            setMode('reposition');
            setStatus('Click the map to move this object.');
        }
    });
    moveBtn.id = 'ce-reposition';
    wpBtn = button('Click map to add waypoint', 'alt', function () {
        if (!selectedId)
            return;
        if (mode === 'addwp')
            setMode(null);
        else {
            setMode('addwp');
            setStatus('Click the map to append waypoints.');
        }
    });
    wpBtn.id = 'ce-add-wp';
    const clearTrail = button('Clear trail', 'alt', function () {
        const ent = byId(selectedId);
        if (!ent)
            return;
        ent.trail = [];
        syncOne(ent);
        scheduleSave();
    });
    const dup = button('Duplicate', 'alt', function () { if (selectedId) duplicateEntity(selectedId); });
    dup.id = 'ce-duplicate';
    const center = button('Center', 'alt', function () { centerOn(byId(selectedId)); });
    center.id = 'ce-center';
    const follow = button('Follow', '', function () { toggleFollow(selectedId); });
    follow.id = 'ce-follow';
    follow.dataset.for = '';
    const del = button('Delete', 'danger', function () { if (selectedId) removeEntity(selectedId); });
    del.id = 'ce-delete';
    followBtns = [follow];
    editActs.appendChild(moveBtn);
    editActs.appendChild(wpBtn);
    editActs.appendChild(clearTrail);
    editActs.appendChild(dup);
    editActs.appendChild(center);
    editActs.appendChild(follow);
    editActs.appendChild(del);
    editorEl.appendChild(editActs);
    editorEl.addEventListener('input', readEditor);
    editorEl.addEventListener('change', readEditor);
    panel.appendChild(editorEl);

    const tools = el('div', 'ce-list-tools');
    searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Search objects';
    searchInput.id = 'ce-search';
    searchInput.addEventListener('input', renderList);
    filterSelect = document.createElement('select');
    filterSelect.id = 'ce-filter';
    [['all', 'All'], ['plane', 'Planes'], ['drone', 'Drones'], ['ground', 'Ground'], ['other', 'Other'], ['hidden', 'Hidden']].forEach(function (pair) {
        const o = document.createElement('option');
        o.value = pair[0];
        o.textContent = pair[1];
        filterSelect.appendChild(o);
    });
    filterSelect.addEventListener('change', renderList);
    tools.appendChild(searchInput);
    tools.appendChild(filterSelect);
    panel.appendChild(tools);
    listEl = el('div');
    listEl.id = 'ce-list';
    panel.appendChild(listEl);

    const io = el('div', 'ce-io');
    const exp = button('Export JSON', 'alt', exportJson);
    exp.id = 'ce-export';
    const impLabel = el('label', 'ce-btn alt');
    impLabel.textContent = 'Import JSON';
    impLabel.style.display = 'inline-block';
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.id = 'ce-import';
    file.style.display = 'none';
    file.addEventListener('change', function () {
        const f = file.files && file.files[0];
        if (!f)
            return;
        const reader = new FileReader();
        reader.onload = function () {
            try {
                importData(JSON.parse(String(reader.result)), replaceBox.checked);
            } catch (e) {
                setStatus('Import failed: that file is not valid JSON.');
            }
            file.value = '';
        };
        reader.readAsText(f);
    });
    impLabel.appendChild(file);
    const replaceBox = document.createElement('input');
    replaceBox.type = 'checkbox';
    replaceBox.id = 'ce-import-replace';
    const replaceLabel = el('label', 'ce-check');
    replaceLabel.appendChild(replaceBox);
    replaceLabel.appendChild(el('span', null, 'Replace existing'));
    io.appendChild(exp);
    io.appendChild(impLabel);
    io.appendChild(replaceLabel);
    panel.appendChild(io);

    host.appendChild(panel);

    popup = el('div', 'ce-popup hidden');
    popup.id = 'ce-popup';
    const popX = button('\u00d7', 'alt tiny ce-pop-x', hidePopup);
    popup.appendChild(popX);
    popupTitle = el('div', 'ce-popup-title');
    popupMeta = el('div', 'ce-popup-meta');
    popupNotes = el('div', 'ce-popup-notes');
    popup.appendChild(popupTitle);
    popup.appendChild(popupMeta);
    popup.appendChild(popupNotes);
    const popActs = el('div', 'ce-popup-actions');
    popActs.appendChild(button('Edit', '', function () {
        const id = popupId;
        openPanel();
        select(id);
    }));
    popActs.appendChild(button('Duplicate', 'alt', function () { if (popupId) duplicateEntity(popupId); }));
    popActs.appendChild(button('Center', 'alt', function () { centerOn(byId(popupId)); }));
    const popFollow = button('Follow', '', function () { if (popupId) toggleFollow(popupId); refreshFollowLabels(); });
    popFollow.id = 'ce-popup-follow';
    followBtns.push(popFollow);
    popActs.appendChild(popFollow);
    popActs.appendChild(button('Delete', 'danger', function () { if (popupId) removeEntity(popupId); }));
    popup.appendChild(popActs);
    host.appendChild(popup);

    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape')
            return;
        if (mode) {
            setMode(null);
            setStatus('');
        } else if (popupId) {
            hidePopup();
        }
    });
}

function attach(olMap) {
    if (attached || !olMap)
        return;
    map = olMap;
    ceSource = new ol.source.Vector();
    trailSource = new ol.source.Vector();
    trailLayer = new ol.layer.Vector({
        name: 'customEntityTrails',
        title: 'Custom object trails',
        source: trailSource,
        zIndex: 240,
        updateWhileAnimating: true,
        updateWhileInteracting: true,
        renderBuffer: 128,
    });
    ceLayer = new ol.layer.Vector({
        name: 'customEntities',
        type: 'overlay',
        title: 'Custom objects',
        source: ceSource,
        zIndex: 260,
        updateWhileAnimating: true,
        updateWhileInteracting: true,
        renderBuffer: 128,
    });
    const stack = (function () {
        const top = map.getLayers();
        let target = top;
        top.forEach(function (layer) {
            if (target === top && layer.getLayers)
                target = layer.getLayers();
        });
        return target;
    })();
    stack.push(trailLayer);
    stack.push(ceLayer);
    try {
        if (typeof loStore !== 'undefined' && loStore['layer_customEntities'] == 'false')
            ceLayer.setVisible(false);
        ceLayer.on('change:visible', function () {
            if (typeof loStore !== 'undefined')
                loStore['layer_customEntities'] = ceLayer.getVisible();
        });
    } catch (e) { /* layer visibility is optional */ }

    translate = new ol.interaction.Translate({
        layers: [ceLayer],
        hitTolerance: 8,
    });
    translate.on('translatestart', function (e) {
        dragging = true;
        const feat = e.features && e.features.item ? e.features.item(0) : null;
        dragId = feat ? feat.get('ceId') : null;
    });
    translate.on('translateend', function (e) {
        dragging = false;
        const feats = e.features;
        if (feats && feats.forEach) {
            feats.forEach(function (feat) {
                const id = feat.get('ceId');
                const ent = byId(id);
                if (!ent)
                    return;
                const ll = ol.proj.toLonLat(feat.getGeometry().getCoordinates());
                ent.lon = wrapLon(ll[0]);
                ent.lat = clampNum(ll[1], -85, 85, ent.lat);
                pushTrail(ent);
                if (selectedId === id)
                    fillCoords(ent);
                patchRow(ent);
                refreshPopup();
            });
        }
        dragId = null;
        scheduleSave();
    });
    map.addInteraction(translate);

    loadStored();
    buildUi();
    syncAll();
    renderList();
    attached = true;
    lastTick = performance.now();
    timer = setInterval(tick, 400);
}

function tick() {
    if (!attached)
        return;
    const now = performance.now();
    let dt = (now - lastTick) / 1000;
    lastTick = now;
    if (!isFinite(dt) || dt < 0)
        dt = 0;
    if (dt > 2)
        dt = 2;
    let moved = false;
    for (let i = 0; i < entities.length; i++) {
        if (stepMotion(entities[i], dt)) {
            moved = true;
            syncOne(entities[i]);
            if (entities[i].id === selectedId)
                softMotionFields(entities[i]);
            patchRow(entities[i]);
        }
    }
    if (followId && map && !map.getView().getInteracting()) {
        const ent = byId(followId);
        if (ent)
            map.getView().setCenter(ol.proj.fromLonLat([ent.lon, ent.lat]));
    }
    if (moved)
        refreshPopup();
    if (moved && now - motionSaveAt > 2000) {
        motionSaveAt = now;
        persist();
    }
}

window.CustomEntities = {
    attach: attach,
    onMapClick: onMapClick,
    tick: tick,
    togglePanel: togglePanel,
};

})();
