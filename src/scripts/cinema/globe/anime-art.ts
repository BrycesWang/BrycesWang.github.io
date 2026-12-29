// @ts-nocheck
/**
 * ACT 04: Pure 2D Canvas cel-shaded anime vehicle & chibi traveler celebration art
 * extracted from the approved final edition (zero legacy 2D SVG map loop).
 */

import type { LifeAnimeArtAPI } from './types';
import { getSiteLang } from '../store';

const VB_W = 1600;
  const VB_H = 900;
  const INK = '#192030';
  const MAX_PARTICLES = 42;
  const MAX_VISIBLE_CHIBIS = 6;

  const HUB_LABELS = {
    shanghai:  { zh: '上海', en: 'Shanghai' },
    beijing:   { zh: '北京', en: 'Beijing' },
    chengdu:   { zh: '成都', en: 'Chengdu' },
    chongqing: { zh: '重庆', en: 'Chongqing' },
    hangzhou:  { zh: '杭州', en: 'Hangzhou' },
    suzhou:    { zh: '苏州', en: 'Suzhou' },
    dali:      { zh: '大理', en: 'Dali' },
    guangzhou: { zh: '广州', en: 'Guangzhou' },
    shenzhen:  { zh: '深圳', en: 'Shenzhen' },
    xian:      { zh: '西安', en: 'Xi’an' },
    lhasa:     { zh: '拉萨', en: 'Lhasa' },
    urumqi:    { zh: '乌鲁木齐', en: 'Ürümqi' },
    ili:       { zh: '伊犁', en: 'Ili' },
    xiamen:    { zh: '厦门', en: 'Xiamen' },
    tokyo:     { zh: '东京', en: 'Tokyo' },
    kyoto:     { zh: '京都', en: 'Kyoto' },
    zurich:    { zh: '苏黎世', en: 'Zurich' },
    venice:    { zh: '威尼斯', en: 'Venice' },
    rome:      { zh: '罗马', en: 'Rome' },
    paris:     { zh: '巴黎', en: 'Paris' },
    london:    { zh: '伦敦', en: 'London' },
    sf:        { zh: '旧金山', en: 'San Francisco' },
    nyc:       { zh: '纽约', en: 'New York' },
    seattle:   { zh: '西雅图', en: 'Seattle' },
    chiangmai: { zh: '清迈', en: 'Chiang Mai' },
    singapore: { zh: '新加坡', en: 'Singapore' },
    sydney:    { zh: '悉尼', en: 'Sydney' },
    greatwall: { zh: '长城', en: 'Great Wall' }
  };

  /* Destination-themed seasonal particle flavor for on-map arrival celebration */
  const ARRIVAL_FLAVORS = {
    autumn:   { accent: '#d44933', ambient: 'maple' },
    lake:     { accent: '#2f9e95', ambient: 'petal' },
    snow:     { accent: '#c9402b', ambient: 'sparkle' },
    sea:      { accent: '#2c82a8', ambient: 'petal' },
    twilight: { accent: '#c69745', ambient: 'sparkle' }
  };

  /* --------------------------------------------------------------------------
   * 2. MATH, CURVE & HELPER UTILITIES
   * -------------------------------------------------------------------------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = clamp(t, 0, 1);
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
  }

  function travelEase(u) {
    const x = clamp(u, 0, 1);
    // Ultra-steady C2 constant cruise: 4% gentle cubic launch, 92% pure constant linear speed, 4% gentle landing
    const e = 0.04;
    const v = 1 / (1 - (2 * e) / 3);
    if (x < e) {
      const w = x / e;
      return v * e * (w * w - (w * w * w) / 3);
    }
    if (x > 1 - e) {
      const w = (1 - x) / e;
      return 1 - v * e * (w * w - (w * w * w) / 3);
    }
    return (2 * v * e) / 3 + v * (x - e);
  }

  /* Shared Exact Quadratic Bezier Trajectory Formula + 48-sample Cumulative Arc-Length LUT */
  const tripCurveCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  const ARC_LUT_SAMPLES = 48;

  function quadPoint(p0, ctrl, p1, t) {
    const mt = 1 - t;
    return [
      mt * mt * p0[0] + 2 * mt * t * ctrl[0] + t * t * p1[0],
      mt * mt * p0[1] + 2 * mt * t * ctrl[1] + t * t * p1[1]
    ];
  }

  function quadDeriv(p0, ctrl, p1, t) {
    const mt = 1 - t;
    return [
      2 * mt * (ctrl[0] - p0[0]) + 2 * t * (p1[0] - ctrl[0]),
      2 * mt * (ctrl[1] - p0[1]) + 2 * t * (p1[1] - ctrl[1])
    ];
  }

  function quadAngle(p0, ctrl, p1, t) {
    const d = quadDeriv(p0, ctrl, p1, t);
    return Math.atan2(d[1], d[0]);
  }

  
function getLang() { return getSiteLang(); }

  function pickText(val, lang) {
    if (val == null) return '';
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    if (typeof val === 'object') return val[lang] || val.zh || val.en || '';
    return '';
  }

  function normalizeTransport(raw) {
    const s = String(raw || 'plane').toLowerCase().trim();
    if (s === 'hsr' || s === 'shinkansen' || s === 'bullet' || s === 'highspeed' || s === '高铁') return 'hsr';
    if (s === 'train' || s === 'rail' || s === 'cog' || s === 'locomotive' || s === '火车') return 'train';
    if (s === 'car' || s === 'drive' || s === 'road' || s === 'van' || s === 'suv' || s === '自驾') return 'car';
    if (s === 'ship' || s === 'ferry' || s === 'boat' || s === 'sail' || s === '渡轮' || s === '船') return 'ship';
    if (s === 'bike' || s === 'cycle' || s === 'bicycle' || s === '骑行') return 'bike';
    return 'plane';
  }

  function getTripDestName(trip, lang) {
    if (!trip) return lang === 'en' ? 'Horizon' : '远方';
    const direct = pickText(trip.toName, lang)
      || pickText(trip.destination, lang)
      || pickText(trip.dest, lang)
      || pickText(trip.toLabel, lang)
      || pickText(trip.to, lang);
    if (direct) return direct;
    if (trip.toHub && HUB_LABELS[trip.toHub]) return HUB_LABELS[trip.toHub][lang];
    return pickText(trip.title, lang) || (trip.toHub ? String(trip.toHub) : (lang === 'en' ? 'Destination' : '目的地'));
  }

  const ZH_DIGIT_MAP = {
    一: 1, 二: 2, 两: 2, 兩: 2, 双: 2, 雙: 2,
    三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9
  };

  function parseChineseSmallInt(token) {
    if (!token) return 0;
    if (token === '十') return 10;
    const tenIdx = token.indexOf('十');
    if (tenIdx >= 0) {
      const tens = tenIdx === 0 ? 1 : (ZH_DIGIT_MAP[token[tenIdx - 1]] || 0);
      const ones = tenIdx < token.length - 1 ? (ZH_DIGIT_MAP[token[tenIdx + 1]] || 0) : 0;
      return tens * 10 + ones;
    }
    return ZH_DIGIT_MAP[token] || 0;
  }

  function parsePeopleStringCount(rawStr) {
    const s = String(rawStr || '').trim();
    if (!s) return 0;
    // Match explicit Arabic counts like "8人", "12 travelers", "6位", or standalone number
    const numMatch = s.match(/(\d+)\s*(?:人|位|名|travelers?|people|persons?|friends?|companions?|pax)?/i);
    if (numMatch) {
      const n = Number(numMatch[1]);
      if (Number.isFinite(n) && n >= 1) return Math.round(n);
    }
    // Match Chinese numerals like "六人", "八人", "十二人", "双人", "独行"
    const zhMatch = s.match(/([一二两兩双雙三四五六七八九]?十[一二三四五六七八九]?|[一二两兩双雙三四五六七八九])\s*(?:人|位|名|同游|同行|小队|团)/);
    if (zhMatch) {
      const n = parseChineseSmallInt(zhMatch[1]);
      if (n >= 1) return n;
    }
    if (/独行|独自|一人|solo/i.test(s)) return 1;
    return 0;
  }

  function getTripPeopleCount(trip) {
    if (!trip) return 1;
    const explicit = trip.peopleCount != null
      ? trip.peopleCount
      : (trip.companionCount != null
        ? trip.companionCount
        : (trip.companionsCount != null ? trip.companionsCount : null));
    if (explicit != null) {
      const n = Number(explicit);
      if (Number.isFinite(n) && n >= 1) return Math.max(1, Math.round(n));
    }
    if (Array.isArray(trip.companions) && trip.companions.length > 0) {
      return trip.companions.length;
    }
    if (trip.people != null) {
      const zhText = typeof trip.people === 'object' ? (trip.people.zh || '') : String(trip.people);
      const enText = typeof trip.people === 'object' ? (trip.people.en || '') : '';
      const parsed = parsePeopleStringCount(zhText) || parsePeopleStringCount(enText);
      if (parsed >= 1) return parsed;
    }
    return 1;
  }

  function getTripPeopleText(trip, count, lang, compact) {
    const custom = pickText(trip && trip.people, lang);
    if (custom && !compact) return custom;
    if (lang === 'en') {
      return count === 1 ? 'Solo' : count + ' Travelers';
    }
    return count === 1 ? '1人独行' : count + '人同游';
  }

  function resolveArrivalFlavor(trip) {
    if (trip && trip.theme && ARRIVAL_FLAVORS[trip.theme]) return ARRIVAL_FLAVORS[trip.theme];
    const hub = String((trip && trip.toHub) || '').toLowerCase();
    const title = String(pickText(trip && (trip.title || trip.destination || trip.toName), 'zh') || '').toLowerCase();
    if (/kyoto|tokyo|beijing|xian|greatwall/.test(hub) || /秋|红叶|枫|京|安/.test(title)) return ARRIVAL_FLAVORS.autumn;
    if (/lhasa/.test(hub) || /雪|拉萨|高原|西藏/.test(title)) return ARRIVAL_FLAVORS.snow;
    if (/ili|urumqi|dali|zurich/.test(hub) || /湖|草原|疆|洱海|阿尔卑斯|山/.test(title)) return ARRIVAL_FLAVORS.lake;
    if (/xiamen|venice|sydney|singapore|sf|seattle/.test(hub) || /海|岛|湾|渡轮|威尼斯/.test(title)) return ARRIVAL_FLAVORS.sea;
    return ARRIVAL_FLAVORS.twilight;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawFourPointStar(ctx, x, y, rOuter, rInner, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.restore();
  }

  function drawMapleLeaf(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.26, -size * 0.38);
    ctx.lineTo(size * 0.88, -size * 0.42);
    ctx.lineTo(size * 0.44, size * 0.04);
    ctx.lineTo(size * 0.72, size * 0.56);
    ctx.lineTo(size * 0.14, size * 0.36);
    ctx.lineTo(0, size * 0.85);
    ctx.lineTo(-size * 0.14, size * 0.36);
    ctx.lineTo(-size * 0.72, size * 0.56);
    ctx.lineTo(-size * 0.44, size * 0.04);
    ctx.lineTo(-size * 0.88, -size * 0.42);
    ctx.lineTo(-size * 0.26, -size * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMusicNote(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.1, size * 0.18);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-size * 0.18, size * 0.32, size * 0.28, size * 0.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.06, size * 0.25);
    ctx.lineTo(size * 0.06, -size * 0.48);
    ctx.quadraticCurveTo(size * 0.48, -size * 0.38, size * 0.42, -size * 0.06);
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniHeart(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(253, 250, 242, 0.88)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.55);
    ctx.bezierCurveTo(-size * 0.95, -size * 0.05, -size * 0.85, -size * 0.85, 0, -size * 0.25);
    ctx.bezierCurveTo(size * 0.85, -size * 0.85, size * 0.95, -size * 0.05, 0, size * 0.55);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  function strokeCelHalo(ctx, width) {
    ctx.strokeStyle = 'rgba(253, 250, 242, 0.84)';
    ctx.lineWidth = width || 3.4;
    ctx.stroke();
  }

  /* --------------------------------------------------------------------------
   * 3. PARTICLE SYSTEM (POETIC TRAILS & CELEBRATION BURSTS)
   * -------------------------------------------------------------------------- */
  
function drawPlaneVehicle(ctx, x, y, angle, time, scale) {
    const bob = Math.sin(time * 4.6) * 1.1 * scale;
    const bank = Math.sin(time * 3.1) * 0.04;
    const sunFlip = Math.cos(angle) < 0 ? -1 : 1;

    // 1) Soft ocean / ground cast shadow offset below-right
    ctx.save();
    ctx.translate(x + 5 * scale, y + 15 * scale);
    ctx.rotate(angle + bank);
    ctx.scale(scale * 0.84, scale * 0.84);
    ctx.fillStyle = 'rgba(25, 32, 48, 0.14)';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.quadraticCurveTo(10, -4, 2, -4);
    ctx.lineTo(-9, -20);
    ctx.lineTo(-14, -19);
    ctx.lineTo(-8, -4);
    ctx.lineTo(-18, -3);
    ctx.lineTo(-23, -10);
    ctx.lineTo(-26, -9);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-26, 9);
    ctx.lineTo(-23, 10);
    ctx.lineTo(-18, 3);
    ctx.lineTo(-8, 4);
    ctx.lineTo(-14, 19);
    ctx.lineTo(-9, 20);
    ctx.lineTo(2, 4);
    ctx.quadraticCurveTo(10, 4, 22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2) Main Cel-Shaded Anime Jetliner
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(angle + bank);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Underwing turbofan engines (left & right)
    for (let s = -1; s <= 1; s += 2) {
      ctx.fillStyle = '#e7edf5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      drawRoundedRectPath(ctx, -4.5, s * 8.2 - 2.4, 9.2, 4.8, 2.2);
      ctx.fill();
      ctx.stroke();
      // Brass engine intake lip + tiny turbo glint
      ctx.fillStyle = '#c69745';
      ctx.fillRect(3.2, s * 8.2 - 2.1, 1.8, 4.2);
      const glint = 0.55 + 0.45 * Math.sin(time * 22 + s);
      ctx.fillStyle = `rgba(255, 253, 240, ${glint.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(5.1, s * 8.2, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swept Main Wings (ivory top, cool cel-shadow aft plane, cinnabar wingtips)
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(5.5, s * 3.5);
      ctx.lineTo(-7.5, s * 21.5);
      ctx.lineTo(-13.2, s * 20.4);
      ctx.lineTo(-7.2, s * 3.6);
      ctx.closePath();
      ctx.fillStyle = s === -sunFlip ? '#fcf8ee' : '#eef3f9';
      ctx.fill();
      // Cel trailing-edge shadow band
      ctx.fillStyle = '#d3dce8';
      ctx.beginPath();
      ctx.moveTo(-7.2, s * 3.6);
      ctx.lineTo(-13.2, s * 20.4);
      ctx.lineTo(-10.4, s * 20.9);
      ctx.lineTo(-4.8, s * 3.6);
      ctx.closePath();
      ctx.fill();
      // Cinnabar wingtip flare
      ctx.fillStyle = '#d44933';
      ctx.beginPath();
      ctx.moveTo(-5.6, s * 18.8);
      ctx.lineTo(-7.5, s * 21.5);
      ctx.lineTo(-13.2, s * 20.4);
      ctx.lineTo(-11.8, s * 17.8);
      ctx.closePath();
      ctx.fill();
      // Crisp sumi ink wing contour
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(5.5, s * 3.5);
      ctx.lineTo(-7.5, s * 21.5);
      ctx.lineTo(-13.2, s * 20.4);
      ctx.lineTo(-7.2, s * 3.6);
      ctx.closePath();
      ctx.stroke();
    }

    // Swept Tail Horizontal Stabilizers
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(-14.5, s * 2.2);
      ctx.lineTo(-22.2, s * 10.6);
      ctx.lineTo(-25.4, s * 9.8);
      ctx.lineTo(-20.4, s * 1.8);
      ctx.closePath();
      ctx.fillStyle = '#f8f2e4';
      ctx.fill();
      ctx.fillStyle = '#d44933';
      ctx.beginPath();
      ctx.moveTo(-20.6, s * 8.8);
      ctx.lineTo(-22.2, s * 10.6);
      ctx.lineTo(-25.4, s * 9.8);
      ctx.lineTo(-23.8, s * 7.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }

    // Sleek Aerodynamic Fuselage
    ctx.beginPath();
    ctx.moveTo(22.5, 0);
    ctx.bezierCurveTo(21, -4.4, 12.5, -5.2, 4, -5.0);
    ctx.lineTo(-16.5, -4.1);
    ctx.quadraticCurveTo(-23.5, -2.5, -25.2, 0);
    ctx.quadraticCurveTo(-23.5, 2.5, -16.5, 4.1);
    ctx.lineTo(4, 5.0);
    ctx.bezierCurveTo(12.5, 5.2, 21, 4.4, 22.5, 0);
    ctx.closePath();
    ctx.fillStyle = '#fdf9ef';
    ctx.fill();

    // Clean cel-shaded shadow side of fuselage
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#dce3ee';
    ctx.fillRect(-26, sunFlip > 0 ? 1.1 : -5.6, 50, 4.8);
    // Cinnabar & brass livery cheatlines along fuselage
    ctx.fillStyle = '#d44933';
    ctx.fillRect(-23, -1.0, 35, 2.0);
    ctx.fillStyle = '#e5bc61';
    ctx.fillRect(-22, 1.0, 32, 0.9);
    // Bright top specular highlight strip
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, sunFlip > 0 ? -3.4 : 2.0, 28, 1.3);
    ctx.restore();

    // Fuselage crisp sumi outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22.5, 0);
    ctx.bezierCurveTo(21, -4.4, 12.5, -5.2, 4, -5.0);
    ctx.lineTo(-16.5, -4.1);
    ctx.quadraticCurveTo(-23.5, -2.5, -25.2, 0);
    ctx.quadraticCurveTo(-23.5, 2.5, -16.5, 4.1);
    ctx.lineTo(4, 5.0);
    ctx.bezierCurveTo(12.5, 5.2, 21, 4.4, 22.5, 0);
    ctx.closePath();
    ctx.stroke();

    // Sky-blue anime cockpit windshield with diagonal white glint
    ctx.fillStyle = '#58b4e3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(16.6, -2.5);
    ctx.quadraticCurveTo(19.6, 0, 16.6, 2.5);
    ctx.lineTo(13.4, 2.9);
    ctx.quadraticCurveTo(15.2, 0, 13.4, -2.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(15.2, -1.6);
    ctx.lineTo(17.1, -0.3);
    ctx.stroke();

    // Vertical tail fin dorsal spine (cinnabar + gold emblem)
    ctx.fillStyle = '#d44933';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-14.2, 0);
    ctx.lineTo(-24.8, -1.6);
    ctx.lineTo(-25.8, 0);
    ctx.lineTo(-24.8, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle wingtip nav lights
    ctx.fillStyle = '#53e38a';
    ctx.beginPath();
    ctx.arc(-10.5, 20.6, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a4f';
    ctx.beginPath();
    ctx.arc(-10.5, -20.6, 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawHsrCar(ctx, x, y, angle, scale, carRole, time, alpha) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale * flipY);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Contact shadow
    ctx.fillStyle = 'rgba(25, 32, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 6.8, carRole === 'lead' ? 14 : 11.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Undercarriage bogie skirt
    ctx.fillStyle = '#2d394f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, -10.5, 2.6, carRole === 'lead' ? 21.5 : 21, 3.2, 1.2);
    ctx.fill();
    ctx.stroke();

    if (carRole === 'lead') {
      // Aerodynamic Shinkansen / Fuxing bullet nose
      ctx.beginPath();
      ctx.moveTo(-11, -5.8);
      ctx.lineTo(3.5, -5.8);
      ctx.bezierCurveTo(10.5, -5.8, 15.8, -2.5, 19.2, 1.8);
      ctx.quadraticCurveTo(19.6, 3.6, 17.0, 3.8);
      ctx.lineTo(-11, 3.8);
      ctx.closePath();
      ctx.fillStyle = '#fcf9f2';
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Cool lower cel shadow
      ctx.fillStyle = '#dce3ee';
      ctx.fillRect(-12, 1.2, 34, 3.2);
      // Iconic vermilion + antique gold sweeping stripe
      ctx.fillStyle = '#d44933';
      ctx.beginPath();
      ctx.moveTo(-12, -0.5);
      ctx.lineTo(8, -0.5);
      ctx.quadraticCurveTo(14.5, -0.4, 18.8, 2.1);
      ctx.lineTo(18.8, 3.4);
      ctx.lineTo(-12, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5bc61';
      ctx.fillRect(-12, -1.5, 24, 1.0);
      // Bright porcelain roof highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-11, -5.1, 16, 1.3);
      ctx.restore();

      // Sumi outline
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-11, -5.8);
      ctx.lineTo(3.5, -5.8);
      ctx.bezierCurveTo(10.5, -5.8, 15.8, -2.5, 19.2, 1.8);
      ctx.quadraticCurveTo(19.6, 3.6, 17.0, 3.8);
      ctx.lineTo(-11, 3.8);
      ctx.closePath();
      ctx.stroke();

      // Sloped turquoise cockpit windshield + white specular glint
      ctx.fillStyle = '#2c938c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(4.2, -4.7);
      ctx.quadraticCurveTo(9.2, -4.5, 12.2, -1.7);
      ctx.lineTo(6.4, -1.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c9f7f2';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(6.2, -4.0);
      ctx.lineTo(8.5, -2.3);
      ctx.stroke();

      // Passenger window strip
      ctx.fillStyle = '#339e96';
      ctx.fillRect(-9.2, -3.7, 11.4, 2.1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(-9.2, -3.7, 11.4, 2.1);
      ctx.fillStyle = '#bdf4ee';
      ctx.fillRect(-7.5, -3.4, 2.4, 1.4);
      ctx.fillRect(-2.5, -3.4, 2.4, 1.4);

      // Warm cream nose headlamp glow
      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.ellipse(16.6, 1.5, 1.7, 1.0, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Articulated trailing carriage
      drawRoundedRectPath(ctx, -10.5, -5.7, 21, 9.5, 1.8);
      ctx.fillStyle = '#fcf9f2';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#dce3ee';
      ctx.fillRect(-11, 1.3, 22, 3);
      ctx.fillStyle = '#d44933';
      ctx.fillRect(-11, -0.5, 22, 1.9);
      ctx.fillStyle = '#e5bc61';
      ctx.fillRect(-11, -1.4, 22, 0.9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -5.1, 20, 1.2);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawRoundedRectPath(ctx, -10.5, -5.7, 21, 9.5, 1.8);
      ctx.stroke();

      // Turquoise panoramic window strip
      ctx.fillStyle = '#339e96';
      ctx.fillRect(-8.4, -3.7, 16.8, 2.1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(-8.4, -3.7, 16.8, 2.1);
      ctx.fillStyle = '#bdf4ee';
      ctx.fillRect(-6.5, -3.4, 2.6, 1.4);
      ctx.fillRect(-1.0, -3.4, 2.6, 1.4);
      ctx.fillRect(4.5, -3.4, 2.6, 1.4);

      // Diamond pantograph on middle car
      if (carRole === 'mid') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(-2.5, -5.7);
        ctx.lineTo(0, -8.8);
        ctx.lineTo(2.5, -5.7);
        ctx.moveTo(-3.2, -9.0);
        ctx.lineTo(3.2, -9.0);
        ctx.stroke();
        // Occasional electric spark at pantograph contact
        if (Math.sin(time * 27) > 0.72) {
          ctx.fillStyle = '#8ef7f0';
          drawFourPointStar(ctx, 0, -9.2, 3.4, 1.0, time * 8);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawHsrVehicle(ctx, x, y, angle, time, scale, extras) {
    const spacing = 22.5 * scale;
    const cars = [];
    if (extras && extras.curve && typeof extras.t === 'number') {
      const { p0, ctrl, p1 } = extras.curve;
      const t0 = extras.t;
      const d0 = quadDeriv(p0, ctrl, p1, t0);
      const speedPx = Math.max(24, Math.hypot(d0[0], d0[1]));
      const dtStep = spacing / speedPx;

      for (let k = 2; k >= 1; k--) {
        const tk = t0 - dtStep * k;
        const alpha = clamp((t0 - dtStep * (k - 0.65)) / (dtStep * 0.55), 0, 1);
        if (alpha > 0.04) {
          const ct = clamp(tk, 0, 1);
          const pt = quadPoint(p0, ctrl, p1, ct);
          const ang = quadAngle(p0, ctrl, p1, ct);
          cars.push({ x: pt[0], y: pt[1], angle: ang, role: k === 1 ? 'mid' : 'tail', alpha });
        }
      }
    } else {
      const bx = Math.cos(angle);
      const by = Math.sin(angle);
      cars.push({ x: x - bx * spacing * 2, y: y - by * spacing * 2, angle, role: 'tail', alpha: 1 });
      cars.push({ x: x - bx * spacing, y: y - by * spacing, angle, role: 'mid', alpha: 1 });
    }
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      drawHsrCar(ctx, c.x, c.y, c.angle, scale, c.role, time, c.alpha);
    }
    drawHsrCar(ctx, x, y, angle, scale, 'lead', time, 1);
  }

  function drawRetroTrainCarriage(ctx, x, y, angle, time, scale, alpha) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    const chug = Math.abs(Math.sin(time * 9.5 + 1.2)) * 0.65;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale * flipY);
    ctx.translate(0, -chug);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Shadow
    ctx.fillStyle = 'rgba(25, 32, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 8.2 + chug, 12.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden carriage body (upper ivory, lower cedar wood)
    drawRoundedRectPath(ctx, -11.5, -7.2, 23, 12.0, 2.0);
    ctx.fillStyle = '#f5ebd4';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#c4793e';
    ctx.fillRect(-12, -0.4, 24, 5.8);
    ctx.fillStyle = '#9e5b2b';
    ctx.fillRect(-12, 3.0, 24, 2.4);
    ctx.fillStyle = '#d4a34a';
    ctx.fillRect(-12, -0.9, 24, 1.0);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, -11.5, -7.2, 23, 12.0, 2.0);
    ctx.stroke();

    // 3 arched warm glowing sightseeing windows
    for (let i = -1; i <= 1; i++) {
      const wx = i * 6.4 - 2.1;
      drawRoundedRectPath(ctx, wx, -5.6, 4.2, 4.0, 1.2);
      ctx.fillStyle = '#ffe399';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#fff9df';
      ctx.fillRect(wx + 0.6, -5.0, 1.1, 2.6);
    }

    // Overhanging forest-green curved roof
    ctx.fillStyle = '#2d6a4f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-13.0, -7.0);
    ctx.quadraticCurveTo(0, -10.2, 13.0, -7.0);
    ctx.lineTo(12.2, -5.8);
    ctx.lineTo(-12.2, -5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rotating spoked iron wheels
    for (let wx = -6.8; wx <= 6.8; wx += 13.6) {
      ctx.fillStyle = '#2b3648';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(wx, 5.6, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d4a34a';
      ctx.beginPath();
      ctx.arc(wx, 5.6, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawRetroLocomotive(ctx, x, y, angle, time, scale) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    const chug = Math.abs(Math.sin(time * 9.5)) * 0.85;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale * flipY);
    ctx.translate(0, -chug);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Shadow
    ctx.fillStyle = 'rgba(25, 32, 48, 0.17)';
    ctx.beginPath();
    ctx.ellipse(1, 8.6 + chug, 14.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing amber headlamp light cone ahead
    const beamGrad = ctx.createLinearGradient(13, -3.5, 32, -3.5);
    beamGrad.addColorStop(0, 'rgba(255, 224, 128, 0.48)');
    beamGrad.addColorStop(1, 'rgba(255, 224, 128, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(13, -4.4);
    ctx.lineTo(31, -10.5);
    ctx.lineTo(31, 3.2);
    ctx.lineTo(13, -1.6);
    ctx.closePath();
    ctx.fill();

    // Iron cowcatcher prow
    ctx.fillStyle = '#2d394c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(11.5, 1.5);
    ctx.lineTo(16.8, 5.8);
    ctx.lineTo(11.5, 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flared chimney smokestack with antique brass rim
    ctx.fillStyle = '#232e40';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(5.6, -4.5);
    ctx.lineTo(4.6, -11.4);
    ctx.lineTo(9.4, -11.4);
    ctx.lineTo(8.4, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4a34a';
    drawRoundedRectPath(ctx, 4.1, -12.4, 5.8, 1.9, 0.8);
    ctx.fill();
    ctx.stroke();

    // Brass steam dome
    ctx.fillStyle = '#d4a34a';
    ctx.beginPath();
    ctx.arc(0.4, -5.0, 2.7, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forest-green cylindrical boiler
    drawRoundedRectPath(ctx, -3.5, -5.5, 15.8, 9.0, 2.2);
    ctx.fillStyle = '#2d6a4f';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Cel highlight along top of boiler
    ctx.fillStyle = '#5da885';
    ctx.fillRect(-3.5, -5.1, 16, 2.3);
    // Cel shadow under boiler
    ctx.fillStyle = '#1c4734';
    ctx.fillRect(-3.5, 1.2, 16, 2.6);
    // Antique brass boiler bands
    ctx.fillStyle = '#e0b356';
    ctx.fillRect(0.2, -5.6, 1.4, 9.2);
    ctx.fillRect(5.2, -5.6, 1.4, 9.2);
    ctx.fillRect(9.8, -5.6, 1.4, 9.2);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    drawRoundedRectPath(ctx, -3.5, -5.5, 15.8, 9.0, 2.2);
    ctx.stroke();

    // Rear Engineer Cab (forest green + warm lit window + overhanging curved roof)
    drawRoundedRectPath(ctx, -12.2, -10.0, 9.4, 13.6, 1.5);
    ctx.fillStyle = '#2d6a4f';
    ctx.fill();
    ctx.fillStyle = '#1e4a37';
    ctx.fillRect(-12.0, 0.4, 9.0, 3.0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    drawRoundedRectPath(ctx, -12.2, -10.0, 9.4, 13.6, 1.5);
    ctx.stroke();

    // Warm cab window
    drawRoundedRectPath(ctx, -10.3, -8.3, 5.4, 4.8, 1.1);
    ctx.fillStyle = '#ffe296';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Cab roof
    ctx.fillStyle = '#c9402b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-13.8, -9.8);
    ctx.quadraticCurveTo(-7.5, -12.4, -1.6, -9.8);
    ctx.lineTo(-2.2, -8.8);
    ctx.lineTo(-13.2, -8.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson buffer beam underframe
    ctx.fillStyle = '#c9402b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    drawRoundedRectPath(ctx, -12.6, 2.8, 25.4, 2.8, 1.0);
    ctx.fill();
    ctx.stroke();

    // Glowing brass headlamp
    ctx.fillStyle = '#d4a34a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.fillRect(11.4, -4.6, 2.5, 3.1);
    ctx.strokeRect(11.4, -4.6, 2.5, 3.1);
    ctx.fillStyle = '#fff5bd';
    ctx.beginPath();
    ctx.arc(13.9, -3.1, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Driving wheels + animated reciprocating brass connecting rod
    const wheelAng = time * 10;
    const wheels = [
      { wx: -7.5, r: 3.8 },
      { wx: 0.8, r: 3.8 },
      { wx: 8.6, r: 2.7 }
    ];
    for (let i = 0; i < wheels.length; i++) {
      const w = wheels[i];
      ctx.fillStyle = '#252f42';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(w.wx, 5.5, w.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#d4a34a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(w.wx + Math.cos(wheelAng) * (w.r - 1), 5.5 + Math.sin(wheelAng) * (w.r - 1));
      ctx.lineTo(w.wx - Math.cos(wheelAng) * (w.r - 1), 5.5 - Math.sin(wheelAng) * (w.r - 1));
      ctx.stroke();
      ctx.fillStyle = '#e4ba63';
      ctx.beginPath();
      ctx.arc(w.wx, 5.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    const rodOffX = Math.cos(wheelAng) * 1.6;
    const rodOffY = Math.sin(wheelAng) * 1.6;
    ctx.strokeStyle = '#f2cc72';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7.5 + rodOffX, 5.5 + rodOffY);
    ctx.lineTo(0.8 + rodOffX, 5.5 + rodOffY);
    ctx.stroke();

    ctx.restore();
  }

  function drawTrainVehicle(ctx, x, y, angle, time, scale, extras) {
    const spacing = 26 * scale;
    let cx = x - Math.cos(angle) * spacing;
    let cy = y - Math.sin(angle) * spacing;
    let cAng = angle;
    let cAlpha = 1;
    if (extras && extras.curve && typeof extras.t === 'number') {
      const { p0, ctrl, p1 } = extras.curve;
      const t0 = extras.t;
      const d0 = quadDeriv(p0, ctrl, p1, t0);
      const speedPx = Math.max(24, Math.hypot(d0[0], d0[1]));
      const dtCar = spacing / speedPx;
      cAlpha = clamp((t0 - dtCar * 0.35) / (dtCar * 0.55), 0, 1);
      const ct = clamp(t0 - dtCar, 0, 1);
      const pt = quadPoint(p0, ctrl, p1, ct);
      cx = pt[0];
      cy = pt[1];
      cAng = quadAngle(p0, ctrl, p1, ct);
    }
    if (cAlpha > 0.04) {
      drawRetroTrainCarriage(ctx, cx, cy, cAng, time, scale, cAlpha);
    }
    drawRetroLocomotive(ctx, x, y, angle, time, scale);
  }

  function drawCarVehicle(ctx, x, y, angle, time, scale) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    const bounce = Math.sin(time * 14) * 0.75;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale * flipY);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Ground contact shadow
    ctx.fillStyle = 'rgba(25, 32, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 8.2, 13.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bounce);

    // Warm headlight beam ahead
    const beam = ctx.createLinearGradient(12, 0.5, 29, 0.5);
    beam.addColorStop(0, 'rgba(255, 232, 150, 0.45)');
    beam.addColorStop(1, 'rgba(255, 232, 150, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(12, -1.2);
    ctx.lineTo(29, -6.5);
    ctx.lineTo(29, 6.2);
    ctx.lineTo(12, 2.8);
    ctx.closePath();
    ctx.fill();

    // Rooftop brass luggage rack + tent roll + surfboard/pack
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-8.5, -7.8);
    ctx.lineTo(-8.5, -9.8);
    ctx.lineTo(4.5, -9.8);
    ctx.lineTo(4.5, -7.8);
    ctx.stroke();

    // Cute turquoise tent roll + terracotta pack strapped on roof
    ctx.fillStyle = '#3ea89e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    drawRoundedRectPath(ctx, -7.6, -12.6, 6.8, 3.2, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4664a';
    drawRoundedRectPath(ctx, -0.4, -12.2, 4.5, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();

    // Rear-mounted spare tire
    ctx.fillStyle = '#252f42';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    drawRoundedRectPath(ctx, -14.2, -1.8, 2.6, 5.4, 1.1);
    ctx.fill();
    ctx.stroke();

    // Charming cel-shaded Cream-Mint Overland Camper Van body
    ctx.beginPath();
    ctx.moveTo(-11.8, 4.6);
    ctx.lineTo(-11.8, -5.2);
    ctx.quadraticCurveTo(-11.8, -8.0, -8.5, -8.0);
    ctx.lineTo(4.2, -8.0);
    ctx.quadraticCurveTo(8.2, -8.0, 9.8, -4.4);
    ctx.lineTo(12.2, -1.5);
    ctx.quadraticCurveTo(13.2, -0.4, 13.2, 1.4);
    ctx.lineTo(13.2, 4.6);
    ctx.closePath();
    ctx.fillStyle = '#fdf7e7';
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Celadon-mint lower body
    ctx.fillStyle = '#6ec0b0';
    ctx.fillRect(-13, -0.5, 28, 5.8);
    // Cel lower shadow
    ctx.fillStyle = '#4c998b';
    ctx.fillRect(-13, 2.6, 28, 2.6);
    // Vermilion belt stripe
    ctx.fillStyle = '#d45b43';
    ctx.fillRect(-13, -1.2, 28, 1.1);
    // Bright roof highlight
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-9.5, -7.4, 15, 1.3);
    ctx.restore();

    // Crisp van outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11.8, 4.6);
    ctx.lineTo(-11.8, -5.2);
    ctx.quadraticCurveTo(-11.8, -8.0, -8.5, -8.0);
    ctx.lineTo(4.2, -8.0);
    ctx.quadraticCurveTo(8.2, -8.0, 9.8, -4.4);
    ctx.lineTo(12.2, -1.5);
    ctx.quadraticCurveTo(13.2, -0.4, 13.2, 1.4);
    ctx.lineTo(13.2, 4.6);
    ctx.closePath();
    ctx.stroke();

    // Turquoise panoramic windows with diagonal anime reflection
    ctx.fillStyle = '#73c7d6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    drawRoundedRectPath(ctx, -9.4, -6.2, 6.2, 4.2, 1.0);
    ctx.fill();
    ctx.stroke();
    drawRoundedRectPath(ctx, -1.8, -6.2, 5.2, 4.2, 1.0);
    ctx.fill();
    ctx.stroke();
    // Front windshield
    ctx.beginPath();
    ctx.moveTo(4.8, -6.2);
    ctx.lineTo(7.5, -6.2);
    ctx.lineTo(10.0, -2.0);
    ctx.lineTo(4.8, -2.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crisp white specular slash across windows
    ctx.strokeStyle = '#e7fbff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.6, -5.4);
    ctx.lineTo(-5.8, -2.8);
    ctx.moveTo(0.2, -5.4);
    ctx.lineTo(1.8, -2.8);
    ctx.moveTo(6.2, -5.4);
    ctx.lineTo(7.8, -2.8);
    ctx.stroke();

    // Warm round headlight
    ctx.fillStyle = '#fff1a8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(12.4, 1.2, 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating dark tires with ivory hubcaps & spinning lug ticks
    const wRot = time * 14;
    for (let wx = -7.2; wx <= 7.2; wx += 14.4) {
      ctx.fillStyle = '#222b3d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(wx, 5.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f6eedb';
      ctx.beginPath();
      ctx.arc(wx, 5.2, 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(wRot) * 1.4, 5.2 + Math.sin(wRot) * 1.4);
      ctx.lineTo(wx - Math.cos(wRot) * 1.4, 5.2 - Math.sin(wRot) * 1.4);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawShipVehicle(ctx, x, y, angle, time, scale) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    const bob = Math.sin(time * 5.0) * 1.3;
    const rock = Math.sin(time * 4.0) * 0.055;
    const sailBillow = Math.sin(time * 6.8) * 1.4;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + rock * flipY);
    ctx.scale(scale, scale * flipY);
    ctx.translate(0, bob);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Waterline turquoise foam ripple right beneath hull
    ctx.strokeStyle = 'rgba(57, 163, 160, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 6.2);
    ctx.quadraticCurveTo(-5, 8.2, 3, 6.4);
    ctx.quadraticCurveTo(10, 7.8, 16, 5.8);
    ctx.stroke();

    // Mast & Billowing Anime Mainsail + Jib Sail
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0.8, -1.5);
    ctx.lineTo(0.8, -18.5);
    ctx.stroke();

    // Mainsail (sunlit cream with subtle cel shading)
    ctx.beginPath();
    ctx.moveTo(0.5, -17.2);
    ctx.quadraticCurveTo(-9.2 - sailBillow, -10.0, -10.8, -2.5);
    ctx.quadraticCurveTo(-4.8, -3.5, 0.5, -2.2);
    ctx.closePath();
    ctx.fillStyle = '#fdf9ee';
    ctx.fill();
    ctx.fillStyle = '#e7ddc6';
    ctx.beginPath();
    ctx.moveTo(-8.8, -4.6);
    ctx.quadraticCurveTo(-4.5, -4.8, 0.4, -3.4);
    ctx.lineTo(0.4, -2.2);
    ctx.quadraticCurveTo(-4.8, -3.5, -10.8, -2.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(0.5, -17.2);
    ctx.quadraticCurveTo(-9.2 - sailBillow, -10.0, -10.8, -2.5);
    ctx.quadraticCurveTo(-4.8, -3.5, 0.5, -2.2);
    ctx.closePath();
    ctx.stroke();

    // Forward Jib Sail (soft celadon tint)
    ctx.beginPath();
    ctx.moveTo(1.6, -15.6);
    ctx.quadraticCurveTo(8.5 + sailBillow * 0.7, -9.0, 12.8, -1.8);
    ctx.quadraticCurveTo(7.0, -2.6, 1.6, -2.2);
    ctx.closePath();
    ctx.fillStyle = '#eaf7f4';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Fluttering crimson pennant at masthead
    const wave = Math.sin(time * 12) * 1.8;
    ctx.fillStyle = '#d44933';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0.8, -18.5);
    ctx.quadraticCurveTo(-4.0, -20.2 + wave, -8.5, -18.2 - wave * 0.6);
    ctx.lineTo(-5.8, -16.8);
    ctx.quadraticCurveTo(-2.8, -17.4 + wave * 0.4, 0.8, -16.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cozy wheelhouse cabin
    drawRoundedRectPath(ctx, -7.8, -4.6, 9.2, 4.6, 1.3);
    ctx.fillStyle = '#fcf6e8';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#47a8b8';
    ctx.fillRect(-5.8, -3.5, 5.2, 2.0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.strokeRect(-5.8, -3.5, 5.2, 2.0);

    // Graceful Porcelain-White & Celadon Hull
    ctx.beginPath();
    ctx.moveTo(-13.2, -0.4);
    ctx.lineTo(15.2, -1.0);
    ctx.quadraticCurveTo(13.2, 5.2, 8.6, 5.8);
    ctx.lineTo(-9.8, 5.8);
    ctx.quadraticCurveTo(-12.6, 4.4, -13.2, -0.4);
    ctx.closePath();
    ctx.fillStyle = '#fdf9ef';
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Celadon waterline band
    ctx.fillStyle = '#2e938c';
    ctx.fillRect(-15, 2.6, 32, 3.8);
    // Vermilion trim stripe
    ctx.fillStyle = '#d44933';
    ctx.fillRect(-15, 1.5, 32, 1.2);
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-13.2, -0.4);
    ctx.lineTo(15.2, -1.0);
    ctx.quadraticCurveTo(13.2, 5.2, 8.6, 5.8);
    ctx.lineTo(-9.8, 5.8);
    ctx.quadraticCurveTo(-12.6, 4.4, -13.2, -0.4);
    ctx.closePath();
    ctx.stroke();

    // Brass portholes
    ctx.fillStyle = '#e5be63';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    for (let px = -5.5; px <= 6.5; px += 4.0) {
      ctx.beginPath();
      ctx.arc(px, 0.3, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBikeVehicle(ctx, x, y, angle, time, scale) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    const ped = time * 11;
    const bob = Math.abs(Math.sin(ped)) * 0.7;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale * flipY);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Ground shadow
    ctx.fillStyle = 'rgba(25, 32, 48, 0.15)';
    ctx.beginPath();
    ctx.ellipse(0, 9.6, 12.5, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spinning spoked wheels (rear & front)
    const wheelXs = [-8.2, 8.4];
    for (let i = 0; i < 2; i++) {
      const wx = wheelXs[i];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.arc(wx, 4.8, 4.7, 0, Math.PI * 2);
      ctx.stroke();
      // Spinning brass spokes
      ctx.strokeStyle = '#c69745';
      ctx.lineWidth = 0.85;
      for (let s = 0; s < 3; s++) {
        const a = ped * 1.15 + (s * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(a) * 4.0, 4.8 + Math.sin(a) * 4.0);
        ctx.lineTo(wx - Math.cos(a) * 4.0, 4.8 - Math.sin(a) * 4.0);
        ctx.stroke();
      }
      ctx.fillStyle = '#fdf9ef';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(wx, 4.8, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Mint & antique-brass vintage bicycle frame
    ctx.strokeStyle = '#3da89a';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-8.2, 4.8);
    ctx.lineTo(-1.2, 4.6);
    ctx.lineTo(5.6, -2.2);
    ctx.lineTo(-3.6, -2.0);
    ctx.closePath();
    ctx.moveTo(-1.2, 4.6);
    ctx.lineTo(-4.0, -4.0);
    ctx.moveTo(8.4, 4.8);
    ctx.lineTo(5.0, -5.2);
    ctx.stroke();

    // Brass handlebar & leather saddle
    ctx.strokeStyle = '#c69745';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5.0, -5.2);
    ctx.quadraticCurveTo(3.4, -6.2, 2.2, -5.4);
    ctx.stroke();
    ctx.fillStyle = '#8a5233';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    drawRoundedRectPath(ctx, -6.2, -5.2, 4.4, 1.7, 0.8);
    ctx.fill();
    ctx.stroke();

    // Cute wicker front basket with flowers
    ctx.fillStyle = '#d9a45b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    drawRoundedRectPath(ctx, 6.2, -5.2, 4.2, 3.6, 0.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f28b92';
    ctx.beginPath();
    ctx.arc(8.3, -5.6, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // --- Miniature Anime Chenyu Pedaling on Top ---
    ctx.translate(0, -bob);

    // Fluttering cinnabar scarf behind Chenyu
    const sw1 = Math.sin(time * 12) * 1.8;
    const sw2 = Math.cos(time * 10) * 2.4;
    ctx.fillStyle = '#d44933';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-3.5, -10.5);
    ctx.quadraticCurveTo(-9.2, -12.2 + sw1, -14.8, -9.2 + sw2);
    ctx.lineTo(-13.4, -7.2 + sw2);
    ctx.quadraticCurveTo(-8.4, -9.4 + sw1, -3.2, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated pedaling leg
    const footX = -1.2 + Math.cos(ped) * 2.5;
    const footY = 4.2 + Math.sin(ped) * 2.3;
    const kneeX = -2.2 + Math.cos(ped) * 1.8;
    const kneeY = -0.8 + Math.sin(ped) * 1.2;
    ctx.strokeStyle = '#1f2b44';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-3.6, -5.2);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Teal-and-navy checkered haori torso leaning forward
    ctx.fillStyle = '#2f9e95';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5.6, -4.6);
    ctx.lineTo(-2.4, -11.4);
    ctx.lineTo(2.4, -9.8);
    ctx.lineTo(-0.4, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Checkered haori accent block
    ctx.fillStyle = '#1e2c46';
    ctx.fillRect(-3.6, -8.8, 2.3, 2.3);
    ctx.fillRect(-1.3, -6.5, 2.1, 2.0);

    // Arm reaching forward to handlebars
    ctx.strokeStyle = '#2f9e95';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(0.2, -9.6);
    ctx.lineTo(3.2, -5.8);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Cute Anime Chibi Head (warm porcelain, windswept ink-black hair, rosy blush)
    ctx.fillStyle = '#ffeedc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(1.2, -14.8, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ink-black anime hair & windswept bangs
    ctx.fillStyle = '#1f283b';
    ctx.beginPath();
    ctx.arc(0.4, -15.6, 4.8, Math.PI * 0.72, Math.PI * 2.02);
    ctx.lineTo(2.8, -15.0);
    ctx.lineTo(0.6, -15.8);
    ctx.lineTo(-2.4, -13.0);
    ctx.lineTo(-4.8, -14.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Teal hair highlight
    ctx.strokeStyle = '#4fb9b0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0.6, -15.8, 3.1, -Math.PI * 0.8, -Math.PI * 0.25);
    ctx.stroke();

    // Happy anime eye + rosy cheek
    ctx.fillStyle = '#f59b90';
    ctx.beginPath();
    ctx.ellipse(3.2, -13.6, 1.1, 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(3.4, -14.6, 1.1, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.restore();
  }

  function drawVehicleWake(ctx, mode, x, y, angle, time, scale) {
    const flipY = Math.cos(angle) < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale * (mode === 'plane' ? 1 : flipY));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (mode === 'plane') {
      // Twin ivory contrails trailing smoothly from both wingtip engines
      for (let s = -1; s <= 1; s += 2) {
        const grad = ctx.createLinearGradient(-10, s * 8.4, -56, s * 11.2);
        grad.addColorStop(0, 'rgba(255, 252, 244, 0.72)');
        grad.addColorStop(0.55, 'rgba(244, 249, 255, 0.34)');
        grad.addColorStop(1, 'rgba(244, 249, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-10, s * 8.4);
        ctx.quadraticCurveTo(
          -32,
          s * 9.8 + Math.sin(time * 5.2 + s) * 1.1,
          -56,
          s * 11.4 - Math.cos(time * 4.1 + s) * 1.3
        );
        ctx.stroke();

        // Soft condensation wisps along contrail
        for (let k = 0; k < 3; k++) {
          const u = ((time * 1.35 + k * 0.33 + (s > 0 ? 0.16 : 0)) % 1);
          const px = -14 - u * 36;
          const py = s * (8.6 + u * 2.4) + Math.sin(time * 4 + k * 2) * 0.8;
          ctx.fillStyle = `rgba(255, 252, 246, ${((1 - u) * 0.42).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.5 + u * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (mode === 'hsr') {
      // Sleek cyan-gold slipstream streaks behind articulated bullet train
      const grad = ctx.createLinearGradient(-56, 0, -88, 0);
      grad.addColorStop(0, 'rgba(136, 232, 224, 0.62)');
      grad.addColorStop(1, 'rgba(136, 232, 224, 0)');
      ctx.strokeStyle = grad;
      for (const oy of [-3.6, 0.8, 4.2]) {
        ctx.lineWidth = oy === 0.8 ? 2.0 : 1.3;
        ctx.beginPath();
        ctx.moveTo(-55, oy);
        ctx.lineTo(-84 - ((time * 28 + Math.abs(oy) * 9) % 10), oy);
        ctx.stroke();
      }
    } else if (mode === 'train') {
      // Billowing warm ivory locomotive steam puffs curling back from chimney
      for (let k = 0; k < 5; k++) {
        const u = (time * 1.1 + k * 0.2) % 1;
        const px = 6 - u * 44;
        const py = -12.5 - u * 11 + Math.sin(u * 5 + k) * 1.4;
        const rad = 2.0 + u * 4.4;
        ctx.fillStyle = `rgba(252, 248, 238, ${((1 - u) * 0.66).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'ship') {
      // Crisp turquoise & white V-wake foam behind hull
      for (let s = -1; s <= 1; s += 2) {
        const grad = ctx.createLinearGradient(-12, 4.5, -42, 4.5 + s * 10);
        grad.addColorStop(0, 'rgba(232, 252, 250, 0.72)');
        grad.addColorStop(0.5, 'rgba(72, 182, 180, 0.42)');
        grad.addColorStop(1, 'rgba(72, 182, 180, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-12, 4.8);
        ctx.quadraticCurveTo(-26, 5.4 + s * 4.5 + Math.sin(time * 6 + s) * 0.9, -42, 5.2 + s * 10.5);
        ctx.stroke();
      }
    } else {
      // Soft road dust / breeze motes behind overland camper van or bicycle
      for (let k = 0; k < 4; k++) {
        const u = (time * 1.4 + k * 0.25) % 1;
        const px = -12 - u * 22;
        const py = 5.4 - u * 4.2 + Math.sin(time * 5 + k) * 0.9;
        ctx.fillStyle = `rgba(235, 224, 198, ${((1 - u) * 0.52).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + u * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawAnimeVehicle(ctx, type, x, y, angle, time, scale, extras) {
    const mode = normalizeTransport(type);
    const sc = scale != null ? scale : 1;
    drawVehicleWake(ctx, mode, x, y, angle, time, sc);
    if (mode === 'plane') drawPlaneVehicle(ctx, x, y, angle, time, sc);
    else if (mode === 'hsr') drawHsrVehicle(ctx, x, y, angle, time, sc, extras);
    else if (mode === 'train') drawTrainVehicle(ctx, x, y, angle, time, sc, extras);
    else if (mode === 'car') drawCarVehicle(ctx, x, y, angle, time, sc);
    else if (mode === 'ship') drawShipVehicle(ctx, x, y, angle, time, sc);
    else if (mode === 'bike') drawBikeVehicle(ctx, x, y, angle, time, sc);
  }

  /* --------------------------------------------------------------------------
   * 5. 6 DISTINCT HAND-CRAFTED ANIME CHIBI PERSONAS (STUDIO GHIBLI CRAFT)
   *    Origin (x, y) is feet ground contact point. Canonical height ~ 54px.
   *    0: Chenyu (camera), 1: 林岚 (matcha), 2: 阿哲 (guitar), 3: 苏晴 (lantern),
   *    4: 陆鸣 (headphones & Polaroid), 5: 小柚 (ribbon, pennant & gelato)
   * -------------------------------------------------------------------------- */
  function drawChibiEyesAndFace(ctx, variant, time, mood, irisMain, irisLight) {
    // Periodic natural blink (~0.14s every ~3.4s)
    const blinkCycle = (time + variant * 1.17) % 3.5;
    const isBlinking = blinkCycle > 3.34;
    const isPeakCheer = mood === 'cheer' && Math.sin(time * 4.2 + variant * 1.3) > 0.72;

    // Soft rosy oval cheek blush + tiny anime blush ticks
    ctx.fillStyle = 'rgba(245, 155, 144, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-6.8, -31.2, 2.7, 1.55, 0, 0, Math.PI * 2);
    ctx.ellipse(6.8, -31.2, 2.7, 1.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(222, 108, 98, 0.55)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-7.6, -30.6); ctx.lineTo(-6.9, -31.6);
    ctx.moveTo(-6.4, -30.6); ctx.lineTo(-5.7, -31.6);
    ctx.moveTo(5.8, -30.6);  ctx.lineTo(6.5, -31.6);
    ctx.moveTo(7.0, -30.6);  ctx.lineTo(7.7, -31.6);
    ctx.stroke();

    // Expressive Anime Eyes (left & right)
    for (let side = -1; side <= 1; side += 2) {
      const ex = side * 5.2;
      const ey = -34.2;
      if (isBlinking || isPeakCheer) {
        // Joyful curved anime smile-eyes ^ ^
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 1.4, 2.9, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else {
        // White sclera base
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 3.1, 3.55, 0, 0, Math.PI * 2);
        ctx.fill();
        // Deep anime iris
        ctx.fillStyle = irisMain;
        ctx.beginPath();
        ctx.ellipse(ex + side * 0.15, ey + 0.15, 2.45, 3.05, 0, 0, Math.PI * 2);
        ctx.fill();
        // Luminous lower iris crescent
        ctx.fillStyle = irisLight;
        ctx.beginPath();
        ctx.arc(ex + side * 0.15, ey + 1.35, 1.65, 0.15, Math.PI - 0.15);
        ctx.fill();
        // Dark pupil center
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + side * 0.15, ey + 0.05, 1.1, 0, Math.PI * 2);
        ctx.fill();
        // Crisp upper-left white catchlight + lower-right pinpoint sparkle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex - 0.9, ey - 1.15, 1.05, 0.85, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + 1.0, ey + 1.2, 0.55, 0, Math.PI * 2);
        ctx.fill();
        // Thick curved sumi upper eyelash arch
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 0.3, 3.25, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
    }

    // Delicate Happy Anime Smile
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    if (variant === 2 || variant === 5 || isPeakCheer) {
      // Joyful open anime D smile with warm coral interior
      ctx.fillStyle = '#e87d76';
      ctx.beginPath();
      ctx.moveTo(-2.5, -29.2);
      ctx.quadraticCurveTo(0, -29.6, 2.5, -29.2);
      ctx.quadraticCurveTo(2.1, -26.3, 0, -26.3);
      ctx.quadraticCurveTo(-2.1, -26.3, -2.5, -29.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (variant === 1) {
      // Cute cat-smile ω
      ctx.beginPath();
      ctx.moveTo(-2.6, -28.9);
      ctx.quadraticCurveTo(-1.3, -27.2, 0, -28.6);
      ctx.quadraticCurveTo(1.3, -27.2, 2.6, -28.9);
      ctx.stroke();
    } else {
      // Sweet curved anime smile ᴗ
      ctx.beginPath();
      ctx.arc(0, -29.8, 2.4, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
    }
  }

  function drawChibiHeadShape(ctx) {
    // Sculpted anime chibi face contour (soft cheeks + delicate rounded chin)
    ctx.beginPath();
    ctx.moveTo(0, -48.5);
    ctx.bezierCurveTo(11.5, -48.5, 14.4, -40.5, 13.6, -33.2);
    ctx.bezierCurveTo(13.0, -27.6, 6.2, -24.4, 0, -24.4);
    ctx.bezierCurveTo(-6.2, -24.4, -13.0, -27.6, -13.6, -33.2);
    ctx.bezierCurveTo(-14.4, -40.5, -11.5, -48.5, 0, -48.5);
    ctx.closePath();
    strokeCelHalo(ctx, 3.2);
    ctx.fillStyle = '#ffeedc';
    ctx.fill();

    // Subtle soft warm cel shadow along chin & forehead hairline
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f2cfb8';
    ctx.beginPath();
    ctx.ellipse(0, -24.2, 10, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawAnimeChibi(ctx, variant, x, y, scale, time, mood) {
    const v = ((Number(variant) || 0) % 6 + 6) % 6;
    const sc = scale != null ? scale : 1;
    const isStill = mood === 'still';

    // Lively squash-and-stretch chibi hop rhythm (staggered cleanly per character!)
    const phase = v * 1.12;
    const rawSin = isStill ? 0 : Math.sin(time * 4.7 + phase);
    const hop = Math.max(0, rawSin);
    const jumpY = isStill ? 0 : -Math.pow(hop, 0.80) * (mood === 'celebrate' || mood === 'cheer' ? 7.4 : 4.2);
    const squash = isStill ? 0 : (hop < 0.18 ? 0.068 * (1 - hop / 0.18) : -0.052 * hop);
    const sx = 1 + squash;
    const sy = 1 / sx;
    const sway = isStill ? 0 : Math.sin(time * 3.0 + phase) * 0.042;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Grounded soft dark-sage contact ellipse shadow directly on map surface (shrinks as chibi hops up)
    const shScale = clamp(1 + jumpY * 0.042, 0.58, 1.06);
    ctx.fillStyle = 'rgba(24, 42, 48, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 12.2 * shScale, 3.1 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(25, 32, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 1.3, 7.6 * shScale, 1.9 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apply squash-and-stretch + hop + gentle joyful tilt
    ctx.translate(0, jumpY);
    ctx.rotate(sway);
    ctx.scale(sx, sy);

    /* ========================================================================
     * LAYER 1: BACK HAIR (drawn behind neck & outfit)
     * ====================================================================== */
    const hairWave = isStill ? 0 : Math.sin(time * 3.5 + phase) * 1.5;
    if (v === 0) {
      // Chenyu: layered ink-black back hair + fluttering cinnabar scarf tail
      ctx.beginPath();
      ctx.moveTo(-14.5, -36);
      ctx.quadraticCurveTo(-16.2, -26, -12.4, -22);
      ctx.lineTo(12.4, -22);
      ctx.quadraticCurveTo(16.2, -26, 14.5, -36);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#1f283b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Fluttering cinnabar scarf tail streaming dynamically to the left
      const scfWave = isStill ? 0 : Math.sin(time * 6.5) * 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, -23.5);
      ctx.quadraticCurveTo(-15.5, -24 + scfWave, -21.5, -18.5 - scfWave * 0.5);
      ctx.lineTo(-19.2, -14.2 - scfWave * 0.5);
      ctx.quadraticCurveTo(-13.8, -19.2 + scfWave, -6.5, -19.5);
      ctx.closePath();
      strokeCelHalo(ctx, 3.0);
      ctx.fillStyle = '#d44933';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    } else if (v === 1) {
      // 林岚: warm chestnut bob hair + twin ribbon buns
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.arc(side * 14.8, -42.5, 4.4, 0, Math.PI * 2);
        strokeCelHalo(ctx, 3.2);
        ctx.fillStyle = '#7c4a32';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        // Vermilion bow ribbons on buns
        ctx.fillStyle = '#d44933';
        ctx.beginPath();
        ctx.ellipse(side * 12.2, -45.2, 2.3, 1.3, side * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Rounded bob back silhouette
      ctx.beginPath();
      ctx.moveTo(-15.2, -37);
      ctx.bezierCurveTo(-16.8, -26.5, -13.2, -20.5, -9.2, -20.8);
      ctx.lineTo(9.2, -20.8);
      ctx.bezierCurveTo(13.2, -20.5, 16.8, -26.5, 15.2, -37);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#7c4a32';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (v === 2) {
      // 阿哲: energetic spiky golden-amber back tufts
      ctx.beginPath();
      ctx.moveTo(-14.5, -36);
      ctx.lineTo(-18.2, -30.5);
      ctx.lineTo(-13.6, -27.5);
      ctx.lineTo(-15.8, -22.5);
      ctx.lineTo(15.8, -22.5);
      ctx.lineTo(13.6, -27.5);
      ctx.lineTo(18.2, -30.5);
      ctx.lineTo(14.5, -36);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#d68f33';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.stroke();
    } else if (v === 3) {
      // 苏晴: long silky raven-indigo flowing hair swaying gracefully!
      ctx.beginPath();
      ctx.moveTo(-14.6, -38);
      ctx.bezierCurveTo(-17.8, -26, -18.2 + hairWave, -12, -13.5 + hairWave * 1.2, -6.5);
      ctx.quadraticCurveTo(0, -4.5, 13.5 + hairWave * 1.2, -6.5);
      ctx.bezierCurveTo(18.2 + hairWave, -12, 17.8, -26, 14.6, -38);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#1e263b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Subtle plum-indigo silky sheen band on lower hair
      ctx.strokeStyle = '#4f5a87';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-13.0 + hairWave * 0.6, -13.5);
      ctx.quadraticCurveTo(0, -11.5, 13.0 + hairWave * 0.6, -13.5);
      ctx.stroke();
    } else if (v === 4) {
      // 陆鸣: tousled silver-slate layered back hair
      ctx.beginPath();
      ctx.moveTo(-14.6, -36);
      ctx.lineTo(-17.0, -29.0);
      ctx.lineTo(-13.8, -25.8);
      ctx.lineTo(-14.8, -21.6);
      ctx.lineTo(14.8, -21.6);
      ctx.lineTo(13.8, -25.8);
      ctx.lineTo(17.0, -29.0);
      ctx.lineTo(14.6, -36);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#7c8fa6';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      // 小柚: warm chestnut rounded bob curving softly inward
      ctx.beginPath();
      ctx.moveTo(-15.0, -37.2);
      ctx.bezierCurveTo(-17.4, -27.2, -15.6, -20.2, -10.2, -20.4);
      ctx.quadraticCurveTo(0, -19.2, 10.2, -20.4);
      ctx.bezierCurveTo(15.6, -20.2, 17.4, -27.2, 15.0, -37.2);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#8c5236';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    /* ========================================================================
     * LAYER 2: FEET, LEGS & DISTINCT ANIME CHIBI OUTFIT
     * ====================================================================== */
    const footKick = isStill ? 0 : Math.sin(time * 4.7 + phase) * 1.5;
    // Petite chibi shoes
    const shoeColors = ['#263147', '#6e3f2b', '#263147', '#c9402b', '#46586e', '#b84f3d'];
    ctx.fillStyle = shoeColors[v];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(-4.3, -2.1 - Math.max(0, footKick), 3.3, 2.2, -0.1, 0, Math.PI * 2);
    strokeCelHalo(ctx, 2.6);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(4.3, -2.1 - Math.max(0, -footKick), 3.3, 2.2, 0.1, 0, Math.PI * 2);
    strokeCelHalo(ctx, 2.6);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.stroke();

    // Short chibi legs / socks
    ctx.fillStyle = (v === 1 || v === 5) ? '#fbf5e8' : '#26344d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.fillRect(-6.2, -7.8, 3.8, 5.2);
    ctx.strokeRect(-6.2, -7.8, 3.8, 5.2);
    ctx.fillRect(2.4, -7.8, 3.8, 5.2);
    ctx.strokeRect(2.4, -7.8, 3.8, 5.2);

    if (v === 0) {
      // === CHENYU: Teal-and-Dark-Navy Checkered Haori Coat over Ivory Shirt + Cinnabar Scarf ===
      ctx.beginPath();
      ctx.moveTo(-7.2, -23.5);
      ctx.lineTo(7.2, -23.5);
      ctx.lineTo(10.6, -7.4);
      ctx.lineTo(-10.6, -7.4);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#2f9e95';
      ctx.fill();

      // Neat checkerboard squares clipped strictly inside haori!
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#1e2d47';
      const cell = 3.7;
      for (let r = 0; r < 5; r++) {
        for (let c = -3; c <= 3; c++) {
          if ((r + c + 10) % 2 === 0) {
            ctx.fillRect(c * cell, -23.5 + r * cell, cell, cell);
          }
        }
      }
      // Ivory inner shirt V-panel down center
      ctx.fillStyle = '#fcf8ee';
      ctx.fillRect(-3.0, -23.5, 6.0, 16.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3.0, -23.5); ctx.lineTo(-3.0, -7.0);
      ctx.moveTo(3.0, -23.5);  ctx.lineTo(3.0, -7.0);
      ctx.stroke();
      ctx.restore();

      // Haori crisp outer ink outline
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-7.2, -23.5);
      ctx.lineTo(7.2, -23.5);
      ctx.lineTo(10.6, -7.4);
      ctx.lineTo(-10.6, -7.4);
      ctx.closePath();
      ctx.stroke();

      // Cozy cinnabar scarf wrap around neck
      ctx.fillStyle = '#d44933';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      drawRoundedRectPath(ctx, -8.2, -25.0, 16.4, 4.6, 2.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eb765e';
      ctx.fillRect(-5.6, -24.2, 11.2, 1.3);
    } else if (v === 1) {
      // === 林岚: Cream Knit Sweater + Ochre Scarf + Pleated Olive Skirt ===
      ctx.beginPath();
      ctx.moveTo(-8.4, -12.6);
      ctx.lineTo(8.4, -12.6);
      ctx.lineTo(10.8, -6.8);
      ctx.lineTo(-10.8, -6.8);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#695b49';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Skirt pleat ticks
      ctx.strokeStyle = '#473c30';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.2, -12.2); ctx.lineTo(-5.2, -7.2);
      ctx.moveTo(0, -12.2);    ctx.lineTo(0, -7.2);
      ctx.moveTo(4.2, -12.2);  ctx.lineTo(5.2, -7.2);
      ctx.stroke();

      // Cream knit sweater torso
      ctx.beginPath();
      ctx.moveTo(-7.2, -23.6);
      ctx.lineTo(7.2, -23.6);
      ctx.lineTo(8.8, -11.4);
      ctx.lineTo(-8.8, -11.4);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#fbf4e4';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Subtle knit hem shadow
      ctx.fillStyle = '#e8dcc3';
      ctx.fillRect(-8.0, -13.6, 16.0, 1.8);

      // Ochre scarf & hanging tassel
      ctx.fillStyle = '#dba03b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      drawRoundedRectPath(ctx, -7.8, -25.0, 15.6, 4.4, 2.0);
      ctx.fill();
      ctx.stroke();
      drawRoundedRectPath(ctx, 2.2, -21.2, 3.6, 6.2, 1.1);
      ctx.fill();
      ctx.stroke();
    } else if (v === 2) {
      // === 阿哲: Deep Indigo Outdoor Parka with Ochre Yoke ===
      ctx.beginPath();
      ctx.moveTo(-7.6, -23.6);
      ctx.lineTo(7.6, -23.6);
      ctx.lineTo(10.4, -7.6);
      ctx.lineTo(-10.4, -7.6);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#2d4673';
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Ochre shoulder yoke
      ctx.fillStyle = '#d99c38';
      ctx.fillRect(-10, -24, 20, 5.4);
      // Parka cel shadow on right
      ctx.fillStyle = '#1f3254';
      ctx.fillRect(3.2, -18.6, 8, 12);
      // Center zipper & pockets
      ctx.strokeStyle = '#f5ecd9';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -23.5); ctx.lineTo(0, -7.6);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-7.6, -23.6);
      ctx.lineTo(7.6, -23.6);
      ctx.lineTo(10.4, -7.6);
      ctx.lineTo(-10.4, -7.6);
      ctx.closePath();
      ctx.stroke();
    } else if (v === 3) {
      // === 苏晴: Coral-Rose Kimono Cardigan + Ivory Obi Sash + Hakama Skirt ===
      ctx.beginPath();
      ctx.moveTo(-8.2, -13.6);
      ctx.lineTo(8.2, -13.6);
      ctx.lineTo(11.4, -6.4);
      ctx.lineTo(-11.4, -6.4);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#333b59';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Coral-rose kimono cardigan upper bodice
      ctx.beginPath();
      ctx.moveTo(-7.6, -23.8);
      ctx.lineTo(7.6, -23.8);
      ctx.lineTo(9.0, -13.2);
      ctx.lineTo(-9.0, -13.2);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#df6c65';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // White kimono crossed collar
      ctx.strokeStyle = '#fcf8ee';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-3.4, -23.6); ctx.lineTo(1.2, -18.2);
      ctx.moveTo(3.4, -23.6);  ctx.lineTo(-0.8, -19.2);
      ctx.stroke();
      // Ivory obi sash + antique gold obijime cord
      ctx.fillStyle = '#f9f1de';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.fillRect(-8.4, -15.6, 16.8, 3.6);
      ctx.strokeRect(-8.4, -15.6, 16.8, 3.6);
      ctx.strokeStyle = '#d4a34a';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-8.2, -13.8); ctx.lineTo(8.2, -13.8);
      ctx.stroke();
    } else if (v === 4) {
      // === 陆鸣: Sage-Celadon Field Jacket + Crisp White Tee + Brass-Rim Headphones Around Neck ===
      ctx.beginPath();
      ctx.moveTo(-7.6, -23.6);
      ctx.lineTo(7.6, -23.6);
      ctx.lineTo(10.5, -7.4);
      ctx.lineTo(-10.5, -7.4);
      ctx.closePath();
      strokeCelHalo(ctx, 3.4);
      ctx.fillStyle = '#4d8b7d';
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Darker sage cel shadow on right
      ctx.fillStyle = '#386f63';
      ctx.fillRect(3.6, -23.6, 7.6, 17);
      // Crisp white tee center panel
      ctx.fillStyle = '#fcfaf4';
      ctx.fillRect(-3.4, -23.6, 6.8, 16.5);
      // Jacket inner lapel seams
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3.4, -23.6); ctx.lineTo(-3.4, -7.2);
      ctx.moveTo(3.4, -23.6);  ctx.lineTo(3.4, -7.2);
      ctx.stroke();
      // Dual utility pocket flaps with tiny brass snaps
      ctx.fillStyle = '#397265';
      ctx.fillRect(-8.8, -13.4, 4.4, 3.8);
      ctx.fillRect(4.4, -13.4, 4.4, 3.8);
      ctx.fillStyle = '#e6bd5c';
      ctx.beginPath();
      ctx.arc(-6.6, -12.3, 0.85, 0, Math.PI * 2);
      ctx.arc(6.6, -12.3, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Field jacket crisp outer ink contour
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-7.6, -23.6);
      ctx.lineTo(7.6, -23.6);
      ctx.lineTo(10.5, -7.4);
      ctx.lineTo(-10.5, -7.4);
      ctx.closePath();
      ctx.stroke();

      // Chunky Brass-Rim Headphones resting comfortably around neck!
      ctx.strokeStyle = '#2d394d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7.2, -23.2);
      ctx.quadraticCurveTo(0, -19.8, 7.2, -23.2);
      ctx.stroke();
      for (let side = -1; side <= 1; side += 2) {
        const hx = side * 6.4;
        const hy = -21.3;
        ctx.fillStyle = '#c69745';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 3.3, 3.7, side * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2a3447';
        ctx.beginPath();
        ctx.ellipse(hx, hy, 1.9, 2.2, side * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fae090';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.55, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
      }
    } else {
      // === 小柚: Warm Coral-Terracotta Knit Cardigan over Cream Pleated Skirt ===
      ctx.beginPath();
      ctx.moveTo(-8.4, -12.8);
      ctx.lineTo(8.4, -12.8);
      ctx.lineTo(11.2, -6.5);
      ctx.lineTo(-11.2, -6.5);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#f6eedb';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Pleat strokes on cream skirt
      ctx.strokeStyle = '#b59d7c';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-5.0, -12.4); ctx.lineTo(-6.2, -6.9);
      ctx.moveTo(-1.6, -12.4); ctx.lineTo(-2.0, -6.9);
      ctx.moveTo(1.8, -12.4);  ctx.lineTo(2.2, -6.9);
      ctx.moveTo(5.0, -12.4);  ctx.lineTo(6.2, -6.9);
      ctx.stroke();

      // Coral-terracotta knit cardigan upper body
      ctx.beginPath();
      ctx.moveTo(-7.4, -23.6);
      ctx.lineTo(7.4, -23.6);
      ctx.lineTo(9.0, -11.8);
      ctx.lineTo(-9.0, -11.8);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#df6b57';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#c45441';
      ctx.fillRect(-9.2, -13.8, 18.4, 2.2);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ivory rounded Peter-Pan collar + sunny ochre cardigan buttons
      ctx.fillStyle = '#fcf8ee';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(-3.2, -23.0, 3.6, 1.9, 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(3.2, -23.0, 3.6, 1.9, -0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8b13d';
      ctx.beginPath();
      ctx.arc(0, -18.8, 1.1, 0, Math.PI * 2);
      ctx.arc(0, -15.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ========================================================================
     * LAYER 3: HEAD, FACE, BANGS & HEADGEAR
     * ====================================================================== */
    drawChibiHeadShape(ctx);

    if (v === 0) {
      drawChibiEyesAndFace(ctx, v, time, mood, '#243a61', '#519bd1');
      // Chenyu: ink-black layered anime bangs + teal specular band + playful ahoge
      ctx.beginPath();
      ctx.moveTo(-14.6, -34.2);
      ctx.bezierCurveTo(-15.5, -46.5, -8.5, -51.2, 0, -51.2);
      ctx.bezierCurveTo(8.5, -51.2, 15.5, -46.5, 14.6, -34.2);
      ctx.lineTo(12.2, -31.8);
      ctx.lineTo(10.6, -38.8);
      ctx.lineTo(6.8, -34.5);
      ctx.lineTo(4.2, -40.2);
      ctx.lineTo(-0.5, -34.0);
      ctx.lineTo(-3.6, -40.0);
      ctx.lineTo(-8.0, -34.8);
      ctx.lineTo(-10.8, -39.0);
      ctx.lineTo(-12.4, -31.8);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#1f283b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Playful bouncing ahoge hair tuft on crown
      const ahoTilt = isStill ? 0 : Math.sin(time * 6.0) * 1.4;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-0.5, -50.6);
      ctx.quadraticCurveTo(2.5 + ahoTilt, -56.4, 6.2 + ahoTilt, -53.8);
      ctx.stroke();

      // Crisp teal anime specular angel-ring highlight band
      ctx.strokeStyle = '#4fb9b0';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-8.5, -44.2);
      ctx.lineTo(-4.8, -45.6);
      ctx.lineTo(-2.4, -44.2);
      ctx.lineTo(1.6, -45.7);
      ctx.lineTo(4.6, -44.2);
      ctx.lineTo(8.5, -45.2);
      ctx.stroke();
    } else if (v === 1) {
      drawChibiEyesAndFace(ctx, v, time, mood, '#6b4228', '#d69754');
      // 林岚: warm chestnut bangs with honey highlight + jaunty cream artist beret!
      ctx.beginPath();
      ctx.moveTo(-14.6, -33.5);
      ctx.bezierCurveTo(-15.2, -46.2, -8.5, -50.5, 0, -50.5);
      ctx.bezierCurveTo(8.5, -50.5, 15.2, -46.2, 14.6, -33.5);
      ctx.lineTo(12.2, -29.8);
      ctx.lineTo(10.4, -38.4);
      ctx.lineTo(6.0, -35.0);
      ctx.lineTo(2.2, -39.5);
      ctx.lineTo(-2.5, -34.8);
      ctx.lineTo(-6.2, -39.2);
      ctx.lineTo(-10.4, -38.4);
      ctx.lineTo(-12.2, -29.8);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#7c4a32';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Chestnut specular highlight
      ctx.strokeStyle = '#c48358';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -41.5, 9.2, Math.PI * 1.22, Math.PI * 1.78);
      ctx.stroke();

      // Cream Artist Beret tilted jauntily on head
      ctx.save();
      ctx.translate(-1.5, -48.2);
      ctx.rotate(-0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.2, 5.2, 0, 0, Math.PI * 2);
      strokeCelHalo(ctx, 3.0);
      ctx.fillStyle = '#f8f0dc';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
      ctx.stroke();
      // Beret cel lower band + cute top stem + brass pin
      ctx.strokeStyle = '#d9cbb0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0.8, 9.2, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -5.0); ctx.lineTo(0.8, -7.4);
      ctx.stroke();
      ctx.fillStyle = '#d44933';
      ctx.beginPath();
      ctx.arc(5.5, 0.4, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (v === 2) {
      drawChibiEyesAndFace(ctx, v, time, mood, '#2d5956', '#5cc9bc');
      // 阿哲: spiky golden-amber anime hair + retro brass aviator goggles!
      ctx.beginPath();
      ctx.moveTo(-14.6, -34.8);
      ctx.lineTo(-16.6, -41.5);
      ctx.lineTo(-12.5, -43.5);
      ctx.lineTo(-13.8, -50.2);
      ctx.lineTo(-6.2, -48.6);
      ctx.lineTo(-2.5, -54.2);
      ctx.lineTo(2.4, -49.5);
      ctx.lineTo(8.8, -53.2);
      ctx.lineTo(10.6, -46.8);
      ctx.lineTo(16.2, -45.2);
      ctx.lineTo(14.6, -34.8);
      ctx.lineTo(11.4, -38.6);
      ctx.lineTo(6.4, -34.6);
      ctx.lineTo(2.0, -39.2);
      ctx.lineTo(-2.5, -34.2);
      ctx.lineTo(-7.2, -39.0);
      ctx.lineTo(-11.4, -38.2);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#d68f33';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Honey specular hair flash
      ctx.strokeStyle = '#fbe088';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-7.5, -45.6); ctx.lineTo(-2.2, -48.4); ctx.lineTo(3.5, -46.2); ctx.lineTo(7.8, -47.6);
      ctx.stroke();

      // Retro Brass Aviator Goggles resting across forehead!
      ctx.strokeStyle = '#5e3d26';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-13.4, -42.2); ctx.lineTo(13.4, -42.2);
      ctx.stroke();
      for (let gx = -5.6; gx <= 5.6; gx += 11.2) {
        ctx.fillStyle = '#c69745';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(gx, -42.4, 4.4, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#68cbd4';
        ctx.beginPath();
        ctx.ellipse(gx, -42.4, 3.1, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(gx - 1.6, -43.6); ctx.lineTo(gx + 0.5, -41.6);
        ctx.stroke();
      }
    } else if (v === 3) {
      drawChibiEyesAndFace(ctx, v, time, mood, '#3b2e5e', '#9c7cd9');
      // 苏晴: silky raven hime-cut bangs + vermilion silk hair-ribbon!
      ctx.beginPath();
      ctx.moveTo(-14.6, -32.8);
      ctx.bezierCurveTo(-15.4, -46.5, -8.5, -51.0, 0, -51.0);
      ctx.bezierCurveTo(8.5, -51.0, 15.4, -46.5, 14.6, -32.8);
      ctx.lineTo(12.4, -27.2);
      ctx.lineTo(10.6, -38.4);
      ctx.lineTo(6.2, -36.5);
      ctx.lineTo(0, -37.2);
      ctx.lineTo(-6.2, -36.5);
      ctx.lineTo(-10.6, -38.4);
      ctx.lineTo(-12.4, -27.2);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#1e263b';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Silky lavender-indigo angel-ring sheen
      ctx.strokeStyle = '#626ea3';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -41.5, 9.6, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      // Vermilion Silk Hair-Ribbon fluttering on right temple
      ctx.save();
      ctx.translate(10.2, -45.6);
      ctx.rotate(0.28 + (isStill ? 0 : Math.sin(time * 5.2) * 0.1));
      ctx.fillStyle = '#d44933';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(-3.6, 0, 3.8, 2.2, -0.25, 0, Math.PI * 2);
      ctx.ellipse(3.6, 0, 3.8, 2.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f28068';
      ctx.beginPath();
      ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (v === 4) {
      drawChibiEyesAndFace(ctx, v, time, mood, '#2f4c6e', '#78b4de');
      // 陆鸣: tousled silver-slate bangs + pale silver highlight + windswept side tuft
      ctx.beginPath();
      ctx.moveTo(-14.6, -34.0);
      ctx.bezierCurveTo(-15.8, -46.8, -8.4, -51.4, 0, -51.2);
      ctx.bezierCurveTo(8.8, -51.0, 15.8, -46.2, 14.6, -34.0);
      ctx.lineTo(12.2, -30.5);
      ctx.lineTo(10.4, -38.8);
      ctx.lineTo(5.8, -33.6);
      ctx.lineTo(2.6, -40.2);
      ctx.lineTo(-2.0, -34.5);
      ctx.lineTo(-6.2, -39.4);
      ctx.lineTo(-9.8, -34.0);
      ctx.lineTo(-12.4, -30.6);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#7c8fa6';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Breezy silver cowlick lock at crown
      const cwTilt = isStill ? 0 : Math.sin(time * 5.2 + 1.1) * 1.2;
      ctx.strokeStyle = '#7c8fa6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-3.2, -50.6);
      ctx.quadraticCurveTo(-6.8 + cwTilt, -55.4, -10.2 + cwTilt, -52.2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.stroke();

      // Pale ice-silver specular highlight arc
      ctx.strokeStyle = '#d8e6f5';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-8.6, -44.6);
      ctx.lineTo(-4.0, -46.4);
      ctx.lineTo(-0.4, -44.8);
      ctx.lineTo(4.2, -46.5);
      ctx.lineTo(8.8, -44.4);
      ctx.stroke();
    } else {
      drawChibiEyesAndFace(ctx, v, time, mood, '#7a4424', '#eda74a');
      // 小柚: warm chestnut bob bangs + glossy honey arc + bright sunny-ochre ribbon bow!
      ctx.beginPath();
      ctx.moveTo(-14.6, -33.0);
      ctx.bezierCurveTo(-15.4, -46.4, -8.5, -50.8, 0, -50.8);
      ctx.bezierCurveTo(8.5, -50.8, 15.4, -46.4, 14.6, -33.0);
      ctx.lineTo(12.4, -27.8);
      ctx.lineTo(10.2, -38.0);
      ctx.lineTo(5.8, -35.6);
      ctx.lineTo(1.2, -38.8);
      ctx.lineTo(-2.6, -35.4);
      ctx.lineTo(-6.6, -38.6);
      ctx.lineTo(-10.2, -37.8);
      ctx.lineTo(-12.4, -27.8);
      ctx.closePath();
      strokeCelHalo(ctx, 3.2);
      ctx.fillStyle = '#8c5236';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Warm honey-caramel highlight sheen
      ctx.strokeStyle = '#d49160';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -41.6, 9.4, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();

      // Bright Sunny-Ochre Ribbon Bow perched jauntily on upper-left crown!
      ctx.save();
      ctx.translate(-8.8, -47.0);
      ctx.rotate(-0.32 + (isStill ? 0 : Math.sin(time * 5.8 + 0.7) * 0.11));
      // Dangling ribbon tails
      ctx.fillStyle = '#d99c2b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-1.0, 1.0);
      ctx.lineTo(-5.2, 6.8);
      ctx.lineTo(-2.2, 6.2);
      ctx.lineTo(0.2, 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1.0, 1.0);
      ctx.lineTo(4.8, 6.6);
      ctx.lineTo(2.0, 6.2);
      ctx.lineTo(-0.2, 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Plump sunny-ochre bow loops
      ctx.beginPath();
      ctx.ellipse(-4.4, -0.4, 4.4, 2.7, -0.22, 0, Math.PI * 2);
      ctx.ellipse(4.4, -0.4, 4.4, 2.7, 0.22, 0, Math.PI * 2);
      strokeCelHalo(ctx, 2.4);
      ctx.fillStyle = '#e8b13d';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      // Bright gold center knot
      ctx.fillStyle = '#fae08a';
      ctx.beginPath();
      ctx.arc(0, -0.2, 1.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    /* ========================================================================
     * LAYER 4: ANIMATED ARMS & SIGNATURE INTERACTIVE PROPS
     * ====================================================================== */
    const armWave = isStill ? 0 : Math.sin(time * 5.4 + phase);

    if (v === 0) {
      // Chenyu raising Vintage 35mm Film Camera with twinkling shutter-flash star!
      ctx.strokeStyle = '#2f9e95';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, -20.5);
      ctx.lineTo(-11.4, -15.5 + armWave * 1.4);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(-11.8, -15.2 + armWave * 1.4, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffeedc';
      ctx.fill();
      ctx.stroke();

      // Right arm holding vintage camera forward-up
      ctx.strokeStyle = '#2f9e95';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(7.2, -20.5);
      ctx.lineTo(10.8, -22.2 - armWave * 1.0);
      ctx.stroke();

      // Vintage 35mm film camera
      const camX = 10.6;
      const camY = -23.8 - armWave * 1.0;
      ctx.fillStyle = '#2a3345';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      drawRoundedRectPath(ctx, camX - 5.2, camY - 3.6, 10.4, 7.2, 1.4);
      ctx.fill();
      ctx.stroke();
      // Brushed silver top plate & brass shutter dial
      ctx.fillStyle = '#e6eaf0';
      ctx.fillRect(camX - 4.8, camY - 3.3, 9.6, 2.2);
      ctx.fillStyle = '#d4a34a';
      ctx.fillRect(camX + 2.4, camY - 4.7, 2.0, 1.3);
      // Camera lens barrel + cyan glass glint
      ctx.fillStyle = '#1b2230';
      ctx.beginPath();
      ctx.arc(camX, camY + 0.6, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d5dce6';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#55c6d4';
      ctx.beginPath();
      ctx.arc(camX - 0.6, camY, 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Periodic twinkling shutter-flash star burst!
      const flashCycle = (time % 2.4) / 2.4;
      if (!isStill && flashCycle < 0.22) {
        const intensity = Math.sin((flashCycle / 0.22) * Math.PI);
        ctx.save();
        ctx.globalAlpha *= intensity;
        ctx.fillStyle = '#fff9d4';
        drawFourPointStar(ctx, camX + 1.2, camY - 1.2, 12.5 * intensity, 2.6 * intensity, time * 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        drawFourPointStar(ctx, camX + 1.2, camY - 1.2, 7.5 * intensity, 1.8 * intensity, Math.PI / 4);
        ctx.fill();
        ctx.restore();
      }
    } else if (v === 1) {
      // 林岚 raising steaming Matcha / Latte Cup with rising aroma curls!
      ctx.strokeStyle = '#fbf4e4';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, -20.5);
      ctx.lineTo(-11.4, -17.2 - armWave * 1.4);
      ctx.stroke();
      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(-11.8, -17.0 - armWave * 1.4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Right arm raised holding matcha-latte cup
      const cupX = 11.6;
      const cupY = -24.2 + armWave * 1.5;
      ctx.strokeStyle = '#fbf4e4';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(7.2, -20.5);
      ctx.lineTo(cupX - 1.2, cupY + 2.2);
      ctx.stroke();

      // Ceramic Matcha Cup
      ctx.fillStyle = '#fdf9ee';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      drawRoundedRectPath(ctx, cupX - 3.6, cupY - 3.8, 7.2, 7.4, 1.4);
      ctx.fill();
      ctx.stroke();
      // Matcha green cardboard sleeve & frothy rim
      ctx.fillStyle = '#5ea373';
      ctx.fillRect(cupX - 3.3, cupY - 1.2, 6.6, 3.0);
      ctx.fillStyle = '#f2e0be';
      ctx.beginPath();
      ctx.ellipse(cupX, cupY - 3.7, 3.5, 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Mug handle
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cupX + 3.6, cupY, 1.9, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      // Tiny curling white steam wisps rising from cup!
      if (!isStill) {
        ctx.strokeStyle = 'rgba(255, 252, 244, 0.9)';
        ctx.lineWidth = 1.25;
        for (let s = -1; s <= 1; s += 2) {
          const stPhase = (time * 1.8 + (s > 0 ? 0.5 : 0)) % 1;
          const sy0 = cupY - 5.2 - stPhase * 6.5;
          ctx.save();
          ctx.globalAlpha *= Math.sin(stPhase * Math.PI);
          ctx.beginPath();
          ctx.moveTo(cupX + s * 1.4, sy0);
          ctx.quadraticCurveTo(cupX + s * 3.0, sy0 - 2.6, cupX + s * 0.8, sy0 - 5.2);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (v === 2) {
      // 阿哲 strumming a Mini Wooden Acoustic Guitar + floating musical notes ♪!
      const strum = isStill ? 0 : Math.sin(time * 11) * 1.8;
      ctx.save();
      ctx.translate(1.5, -14.2);
      ctx.rotate(-0.34);
      ctx.fillStyle = '#6e4326';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.fillRect(-13.5, -1.3, 10.5, 2.6);
      ctx.strokeRect(-13.5, -1.3, 10.5, 2.6);
      ctx.fillStyle = '#de9552';
      ctx.beginPath();
      ctx.ellipse(-1.5, 0, 4.4, 4.0, 0, 0, Math.PI * 2);
      ctx.ellipse(3.6, 0, 5.2, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.arc(1.2, 0, 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e4326';
      ctx.fillRect(4.8, -1.8, 1.3, 3.6);
      ctx.restore();

      // Hands fretting & strumming
      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-8.2, -16.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5.8, -15.2 + strum, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Floating musical note ♪ bobbing above guitar!
      if (!isStill) {
        const nCycle = (time * 0.95) % 1;
        ctx.save();
        ctx.globalAlpha *= Math.sin(nCycle * Math.PI);
        drawMusicNote(ctx, 13.5 + Math.sin(nCycle * 6) * 2.5, -24.0 - nCycle * 14, 6.2, '#d44933');
        ctx.restore();
      }
    } else if (v === 3) {
      // 苏晴 holding glowing paper lantern + tossing crimson maple leaves & sakura petals!
      const lantX = -12.6;
      const lantY = -17.5 + armWave * 1.0;
      ctx.strokeStyle = '#df6c65';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, -20.5);
      ctx.lineTo(lantX + 1.5, lantY - 3.5);
      ctx.stroke();
      const halo = ctx.createRadialGradient(lantX, lantY + 1.5, 1, lantX, lantY + 1.5, 9.5);
      halo.addColorStop(0, 'rgba(255, 224, 130, 0.78)');
      halo.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lantX, lantY + 1.5, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe599';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(lantX, lantY + 1.5, 3.6, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c9402b';
      ctx.fillRect(lantX - 2.2, lantY - 3.3, 4.4, 1.3);
      ctx.fillRect(lantX - 2.2, lantY + 5.2, 4.4, 1.2);

      ctx.strokeStyle = '#df6c65';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(7.2, -20.5);
      ctx.lineTo(12.2, -24.5 - armWave * 1.6);
      ctx.stroke();
      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(12.6, -24.8 - armWave * 1.6, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isStill) {
        const p1 = (time * 0.85) % 1;
        const p2 = (time * 0.85 + 0.5) % 1;
        ctx.save();
        ctx.globalAlpha *= Math.sin(p1 * Math.PI);
        drawMapleLeaf(ctx, 14 + p1 * 7, -27 - p1 * 12, 3.8, p1 * 4, '#d44933');
        ctx.restore();
        ctx.save();
        ctx.globalAlpha *= Math.sin(p2 * Math.PI);
        ctx.translate(10 + p2 * 8, -28 - p2 * 10);
        ctx.rotate(p2 * 5);
        ctx.fillStyle = '#f7b2b8';
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.8, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (v === 4) {
      // 陆鸣 waving warmly + holding mini Polaroid / sketchbook frame with popping golden sparkle ✦!
      ctx.strokeStyle = '#4d8b7d';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-7.4, -20.2);
      ctx.lineTo(-12.2, -16.8 + armWave * 1.8);
      ctx.stroke();
      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(-12.5, -16.6 + armWave * 1.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Right arm holding Polaroid snapshot up-right
      const polX = 12.8;
      const polY = -24.2 - armWave * 1.3;
      ctx.strokeStyle = '#4d8b7d';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(7.4, -20.2);
      ctx.lineTo(polX - 2.0, polY + 2.8);
      ctx.stroke();

      ctx.save();
      ctx.translate(polX, polY);
      ctx.rotate(0.18 + (isStill ? 0 : armWave * 0.06));
      drawRoundedRectPath(ctx, -4.6, -5.4, 9.2, 10.8, 1.1);
      strokeCelHalo(ctx, 2.2);
      ctx.fillStyle = '#fffdf8';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Miniature watercolor scenic photo inside Polaroid
      ctx.fillStyle = '#8ed0e6';
      ctx.fillRect(-3.4, -4.2, 6.8, 6.2);
      ctx.fillStyle = '#4d8b7d';
      ctx.beginPath();
      ctx.moveTo(-3.4, 2.0);
      ctx.lineTo(-0.8, -1.6);
      ctx.lineTo(1.6, 0.4);
      ctx.lineTo(3.4, -1.0);
      ctx.lineTo(3.4, 2.0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f28068';
      ctx.beginPath();
      ctx.arc(1.7, -2.5, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Hand thumb gripping Polaroid bottom edge
      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(polX - 2.2, polY + 3.2, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny golden 4-point sparkle ✦ popping off Polaroid corner!
      if (!isStill) {
        const sp = 0.45 + 0.55 * Math.abs(Math.sin(time * 3.8 + 0.6));
        ctx.save();
        ctx.globalAlpha *= sp;
        ctx.fillStyle = '#f5c962';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.7;
        drawFourPointStar(ctx, polX + 5.2, polY - 6.6 - sp * 1.5, 4.8 * sp, 1.45 * sp, time * 2.2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // 小柚 waving tiny striped travel pennant + holding matcha gelato cone + floating coral heart ♡!
      const penHandX = -12.0;
      const penHandY = -22.6 + armWave * 1.6;
      ctx.strokeStyle = '#df6b57';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, -20.2);
      ctx.lineTo(penHandX + 0.6, penHandY + 1.0);
      ctx.stroke();

      // Brass pennant stick + fluttering striped travel pennant
      const flagWave = isStill ? 0 : Math.sin(time * 8.5) * 1.9;
      ctx.strokeStyle = '#b3883e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(penHandX, penHandY + 3.2);
      ctx.lineTo(penHandX - 2.6, penHandY - 12.6);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(penHandX - 2.6, penHandY - 12.4);
      ctx.quadraticCurveTo(penHandX - 9.0, penHandY - 11.4 + flagWave, penHandX - 14.2, penHandY - 8.6 + flagWave * 0.8);
      ctx.lineTo(penHandX - 1.8, penHandY - 5.4);
      ctx.closePath();
      strokeCelHalo(ctx, 2.0);
      ctx.fillStyle = '#fdf9ef';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#df6b57';
      ctx.fillRect(penHandX - 15, penHandY - 11.2, 14, 2.1);
      ctx.fillStyle = '#3ea89e';
      ctx.fillRect(penHandX - 15, penHandY - 8.2, 14, 2.0);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(penHandX, penHandY, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Right arm holding matcha gelato waffle cone!
      const coneX = 11.8;
      const coneY = -20.8 - armWave * 1.2;
      ctx.strokeStyle = '#df6b57';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(7.2, -20.2);
      ctx.lineTo(coneX - 1.2, coneY + 1.5);
      ctx.stroke();

      // Crisp waffle cone
      ctx.fillStyle = '#dba053';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(coneX - 2.8, coneY - 1.0);
      ctx.lineTo(coneX + 2.8, coneY - 1.0);
      ctx.lineTo(coneX, coneY + 5.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Plump matcha green gelato scoop + creamy shine
      ctx.fillStyle = '#6db377';
      ctx.beginPath();
      ctx.arc(coneX, coneY - 2.6, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c4efc8';
      ctx.beginPath();
      ctx.arc(coneX - 1.0, coneY - 3.6, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffeedc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(coneX - 1.4, coneY + 1.6, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny floating coral heart ♡ bobbing joyfully above!
      if (!isStill) {
        const hCycle = (time * 0.82 + 0.25) % 1;
        ctx.save();
        ctx.globalAlpha *= Math.sin(hCycle * Math.PI);
        drawMiniHeart(ctx, coneX + 2.0 + Math.sin(hCycle * 5.2) * 2.0, coneY - 9.5 - hCycle * 11.5, 4.2, '#df6b57');
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 6. DIRECT ON-MAP HOPPING ANIME CHIBI GATHERING (ZERO DIALOG BOX / CARD!)
   *    Unlimited people count: renders up to 6 distinct chibis directly on the
   *    map with 2.5D staggered formations + sleek floating `+N` overflow badge.
   * -------------------------------------------------------------------------- */
  function getChibiFormationSlots(visibleCount, spread) {
    if (visibleCount <= 1) {
      return [{ v: 0, dx: 0, dy: -2 }];
    }
    if (visibleCount === 2) {
      return [
        { v: 0, dx: -19 * spread, dy: -1 },
        { v: 1, dx: 19 * spread, dy: 2 }
      ];
    }
    if (visibleCount === 3) {
      return [
        { v: 0, dx: 0, dy: -4 },
        { v: 1, dx: -26 * spread, dy: 1 },
        { v: 2, dx: 26 * spread, dy: 1 }
      ];
    }
    if (visibleCount === 4) {
      // Staggered 2+2 crescent directly on the map (back pair drawn first!)
      return [
        { v: 1, dx: -34 * spread, dy: -5 },
        { v: 2, dx: 12 * spread, dy: -4 },
        { v: 0, dx: -12 * spread, dy: 3 },
        { v: 3, dx: 34 * spread, dy: 4 }
      ];
    }
    if (visibleCount === 5) {
      // Staggered 2-row semi-circle (back row 2 interleaved cleanly behind front row 3)
      return [
        { v: 3, dx: -19 * spread, dy: -12 * spread },
        { v: 4, dx: 19 * spread, dy: -12 * spread },
        { v: 1, dx: -36 * spread, dy: 6 * spread },
        { v: 0, dx: 0, dy: 8 * spread },
        { v: 2, dx: 36 * spread, dy: 6 * spread }
      ];
    }
    // 6 chibis: balanced staggered 2-row semi-circle (back row 3, front row 3, zero head occlusion)
    return [
      { v: 3, dx: -40 * spread, dy: -13 * spread },
      { v: 4, dx: -7 * spread, dy: -15 * spread },
      { v: 5, dx: 26 * spread, dy: -13 * spread },
      { v: 1, dx: -26 * spread, dy: 6 * spread },
      { v: 0, dx: 7 * spread, dy: 8 * spread },
      { v: 2, dx: 40 * spread, dy: 6 * spread }
    ];
  }

  function drawFramelessEmoteText(ctx, text, x, y, color, alpha, fontSize) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `800 ${fontSize || 11.5}px "Noto Serif SC", "PingFang SC", "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(253, 250, 242, 0.95)';
    ctx.lineWidth = 3.4;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawOverflowStampBadge(ctx, x, y, extraCount, time, pop, reducedMotion) {
    const label = '+' + extraCount;
    const bob = reducedMotion ? 0 : Math.sin(time * 3.4) * 2.4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(pop, pop);

    ctx.font = '800 11.5px "JetBrains Mono", "Inter", sans-serif';
    const textW = ctx.measureText(label).width;
    const h = 24;
    const w = Math.max(24, Math.ceil(textW + 13));
    const r = h * 0.5;

    // Soft floating drop shadow
    ctx.fillStyle = 'rgba(25, 32, 48, 0.22)';
    drawRoundedRectPath(ctx, -w * 0.5 + 1.2, -h * 0.5 + 2.2, w, h, r);
    ctx.fill();

    // Crisp warm-ivory outer rim so stamp pops over any map color
    ctx.fillStyle = '#fdfaf2';
    drawRoundedRectPath(ctx, -w * 0.5 - 1.6, -h * 0.5 - 1.6, w + 3.2, h + 3.2, r + 1.6);
    ctx.fill();

    // Cinnabar-gold stamp body
    ctx.fillStyle = '#c9402b';
    ctx.strokeStyle = '#f2ca6b';
    ctx.lineWidth = 1.75;
    drawRoundedRectPath(ctx, -w * 0.5, -h * 0.5, w, h, r);
    ctx.fill();
    ctx.stroke();

    // Crisp white tabular `+N` label
    ctx.fillStyle = '#fffdf8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0.5);

    // Subtle twinkling golden corner sparkle
    if (!reducedMotion) {
      const tw = 0.55 + 0.45 * Math.sin(time * 5.2);
      ctx.fillStyle = '#f7d87a';
      drawFourPointStar(ctx, w * 0.5 - 1, -h * 0.5 + 1, 4.2 * tw, 1.3 * tw, time * 1.8);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawOnMapChibiGathering(ctx, trip, destPt, time, arriveElapsed, mode, reducedMotion, opts) {
    const lang = getLang();
    const isSolo = mode === 'solo';
    const totalCount = getTripPeopleCount(trip);
    const visibleCount = Math.min(totalCount, MAX_VISIBLE_CHIBIS);
    const overflowCount = Math.max(0, totalCount - MAX_VISIBLE_CHIBIS);
    const flavor = resolveArrivalFlavor(trip);

    const chibiScale = isSolo
      ? (visibleCount >= 5 ? 0.84 : 0.94)
      : (visibleCount >= 5 ? 0.68 : 0.76);
    const spread = isSolo ? 1.0 : 0.79;

    // Safe map clamping so chibis never clip off-screen or hide behind solo top-right info card
    // (3D Globe callers may pass { noClamp: true } or { bounds: { minX, maxX, minY, maxY } })
    let gx = destPt[0];
    let gy = destPt[1];
    if (!opts || !opts.noClamp) {
      const b = opts && opts.bounds;
      const minX = b && typeof b.minX === 'number' ? b.minX : 90;
      const maxX = b && typeof b.maxX === 'number' ? b.maxX : 1510;
      const minY = b && typeof b.minY === 'number' ? b.minY : 120;
      const maxY = b && typeof b.maxY === 'number' ? b.maxY : 810;
      gx = clamp(gx, minX, maxX);
      gy = clamp(gy, minY, maxY);
      if (!b && isSolo && gx > 1190 && gy < 380) {
        const shiftLeft = gx - 1155;
        const shiftDown = 395 - gy;
        if (shiftLeft <= shiftDown) gx = 1155;
        else gy = 395;
      }
    }

    const slots = getChibiFormationSlots(visibleCount, spread);
    const groupPop = reducedMotion ? 1 : easeOutBack(clamp(arriveElapsed / 0.38, 0, 1));
    const footprintRadius = visibleCount === 1 ? 18 : visibleCount <= 3 ? 34 * spread : 48 * spread;

    ctx.save();

    // 1) Subtle translucent pulsing golden arrival ripple directly on map surface (NO opaque box/podium!)
    const rip1 = reducedMotion ? 0.32 : (time * 0.78) % 1;
    const rip2 = reducedMotion ? 0.68 : (time * 0.78 + 0.5) % 1;
    const drawGroundRipple = (u, baseR) => {
      const alpha = (1 - u) * 0.52 * clamp(groupPop, 0, 1);
      if (alpha <= 0.01) return;
      const rx = baseR * (0.58 + u * 0.78);
      const ry = rx * 0.34;
      ctx.strokeStyle = `rgba(198, 151, 69, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(0.85, 2.1 * (1 - u));
      ctx.beginPath();
      ctx.ellipse(gx, gy + 3, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    };
    drawGroundRipple(rip1, footprintRadius);
    if (!reducedMotion) drawGroundRipple(rip2, footprintRadius * 0.88);

    // Subtle soft translucent golden aura ring right under feet (no solid fill plaque)
    const aura = ctx.createRadialGradient(gx, gy + 2, 2, gx, gy + 2, footprintRadius * 1.05);
    aura.addColorStop(0, 'rgba(247, 214, 120, 0.22)');
    aura.addColorStop(0.6, 'rgba(198, 151, 69, 0.09)');
    aura.addColorStop(1, 'rgba(198, 151, 69, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(gx, gy + 2, footprintRadius * 1.05, footprintRadius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) Render 1..6 distinct hopping anime chibis back-to-front for crisp 2.5D depth!
    const mood = reducedMotion ? 'still' : (isSolo ? 'cheer' : 'celebrate');
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const chPop = reducedMotion ? 1 : easeOutBack(clamp((arriveElapsed - i * 0.045) / 0.36, 0, 1));
      if (chPop <= 0.02) continue;
      drawAnimeChibi(
        ctx,
        slot.v,
        gx + slot.dx,
        gy + slot.dy,
        chibiScale * chPop,
        time,
        mood
      );
    }

    // 3) Delicate floating anime reaction particles directly in the air around the chibis
    if (!reducedMotion) {
      const airTopY = gy - 54 * chibiScale;
      const airSpan = Math.max(26, footprintRadius * 0.95);
      // Drifting sakura petals / autumn maple leaves
      for (let p = 0; p < 3; p++) {
        const u = (time * 0.34 + p * 0.33) % 1;
        const px = gx + Math.sin(time * 1.6 + p * 2.2) * airSpan + (p - 1) * 18;
        const py = airTopY - 12 + u * 34;
        const pAlpha = Math.sin(u * Math.PI) * 0.85 * clamp(groupPop, 0, 1);
        ctx.save();
        ctx.globalAlpha = pAlpha;
        if (flavor.ambient === 'maple') {
          drawMapleLeaf(ctx, px, py, 3.6, time * 2.4 + p, p % 2 === 0 ? '#d44933' : '#e68c3a');
        } else {
          ctx.translate(px, py);
          ctx.rotate(time * 2.6 + p * 1.7);
          ctx.fillStyle = p % 2 === 0 ? '#f7b2b8' : '#fbd4d8';
          ctx.strokeStyle = 'rgba(25, 32, 48, 0.28)';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.0, 1.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Twinkling golden 4-point sparkles, floating ♪ and tiny ♡
      for (let s = 0; s < 2; s++) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 3.2 + s * 2.4));
        const sx = gx + (s === 0 ? -airSpan * 0.82 : airSpan * 0.78);
        const sy = airTopY - 4 - Math.sin(time * 2.8 + s * 1.9) * 5;
        ctx.save();
        ctx.globalAlpha = tw * clamp(groupPop, 0, 1);
        ctx.fillStyle = '#f5c962';
        ctx.strokeStyle = 'rgba(25, 32, 48, 0.55)';
        ctx.lineWidth = 0.6;
        drawFourPointStar(ctx, sx, sy, 4.4 * tw, 1.3 * tw, time * 1.4 + s);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Tiny floating ♪ note & ♡ heart drifting cleanly above the group
      const noteU = (time * 0.55) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(noteU * Math.PI) * 0.9 * clamp(groupPop, 0, 1);
      drawMusicNote(ctx, gx - airSpan * 0.38 + Math.sin(noteU * 5) * 3, airTopY - 6 - noteU * 14, 6.4, '#2f9e95');
      ctx.restore();

      const heartU = (time * 0.48 + 0.5) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(heartU * Math.PI) * 0.92 * clamp(groupPop, 0, 1);
      drawMiniHeart(ctx, gx + airSpan * 0.36 + Math.cos(heartU * 5) * 3, airTopY - 8 - heartU * 13, 4.4, '#d44933');
      ctx.restore();

      // Crisp frameless floating anime emote typography (NO speech bubble box!)
      const emotes = lang === 'en' ? ['SNAP!', '♪', '✦', '♥'] : ['咔嚓!', '♪', '✦', '♥'];
      const emoteCols = ['#c9402b', '#2f9e95', '#c68828', '#df5a52'];
      const emoteSlots = visibleCount === 1 ? [0] : [0, Math.min(slots.length - 1, 2)];
      for (let eIdx = 0; eIdx < emoteSlots.length; eIdx++) {
        const slot = slots[emoteSlots[eIdx]];
        const cyc = (time * 0.44 + eIdx * 0.52) % 1;
        if (cyc < 0.56) {
          const eu = cyc / 0.56;
          const ea = (eu < 0.18 ? eu / 0.18 : eu > 0.78 ? (1 - eu) / 0.22 : 1) * clamp(groupPop, 0, 1);
          const pickIdx = (slot.v + Math.floor(time * 0.44 + eIdx)) % emotes.length;
          drawFramelessEmoteText(
            ctx,
            emotes[pickIdx],
            gx + slot.dx,
            gy + slot.dy - 58 * chibiScale - 6 - eu * 9,
            emoteCols[pickIdx],
            ea,
            isSolo ? 11.5 : 10.5
          );
        }
      }
    }

    // 4) Sleek floating cinnabar-gold `+N` overflow badge when totalCount > 6!
    if (overflowCount > 0) {
      const rawBX = gx + 54 * spread + 10;
      const rawBY = gy - 52 * chibiScale - 4;
      const badgeX = (opts && opts.noClamp) ? rawBX : clamp(rawBX, 40, (opts && opts.bounds && opts.bounds.maxX) || (VB_W - 28));
      const badgeY = (opts && opts.noClamp) ? rawBY : clamp(rawBY, 28, (opts && opts.bounds && opts.bounds.maxY) || (VB_H - 28));
      const badgePop = reducedMotion ? 1 : easeOutBack(clamp((arriveElapsed - 0.24) / 0.34, 0, 1));
      if (badgePop > 0.02) {
        drawOverflowStampBadge(ctx, badgeX, badgeY, overflowCount, time, badgePop, reducedMotion);
      }
    }

    ctx.restore();
  }

  

export const LifeAnimeArt: LifeAnimeArtAPI = {
  drawAnimeVehicle,
  drawAnimeChibi,
  drawOnMapChibiGathering,
  getTripPeopleCount,
  normalizeTransport,
};
