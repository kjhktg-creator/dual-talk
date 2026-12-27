// dual-talk — 서버 번역 엔진 (남부 독음·언어 감지·용어집·추천답변)
// ate-pocket-pickle의 규칙(app.py / index.html)을 Cloudflare Worker용으로 옮긴 것.
import { DEFAULT_GLOSSARY } from './glossary.js';

/* ── 베트남어 → 한글 독음 (남부 기준 '읽기 보조', app.py와 같은 규칙) ── */
var HANGUL_CHO = {'ㄱ':0,'ㄲ':1,'ㄴ':2,'ㄷ':3,'ㄸ':4,'ㄹ':5,'ㅁ':6,'ㅂ':7,'ㅃ':8,'ㅅ':9,'ㅆ':10,'ㅇ':11,'ㅈ':12,'ㅉ':13,'ㅊ':14,'ㅋ':15,'ㅌ':16,'ㅍ':17,'ㅎ':18};
var HANGUL_JV = {'ㅏ':0,'ㅐ':1,'ㅑ':2,'ㅒ':3,'ㅓ':4,'ㅔ':5,'ㅕ':6,'ㅖ':7,'ㅗ':8,'ㅘ':9,'ㅙ':10,'ㅚ':11,'ㅛ':12,'ㅜ':13,'ㅝ':14,'ㅞ':15,'ㅟ':16,'ㅠ':17,'ㅡ':18,'ㅢ':19,'ㅣ':20};
var HANGUL_JT = {'':0,'ㄱ':1,'ㄲ':2,'ㄳ':3,'ㄴ':4,'ㄵ':5,'ㄶ':6,'ㄷ':7,'ㄹ':8,'ㄺ':9,'ㄻ':10,'ㄼ':11,'ㄽ':12,'ㄾ':13,'ㄿ':14,'ㅀ':15,'ㅁ':16,'ㅂ':17,'ㅄ':18,'ㅅ':19,'ㅆ':20,'ㅇ':21,'ㅈ':22,'ㅊ':23,'ㅋ':24,'ㅌ':25,'ㅍ':26,'ㅎ':27};
function composeHangul(cho, jung, jong) {
  var t = jong || '';
  return String.fromCharCode(0xAC00 + (HANGUL_CHO[cho] * 21 + HANGUL_JV[jung]) * 28 + HANGUL_JT[t]);
}
var VI_NORM = (function () {
  var groups = {
    'a': 'aàáảãạ', 'ă': 'ăằắẳẵặ', 'â': 'âầấẩẫậ',
    'e': 'eèéẻẽẹ', 'ê': 'êềếểễệ',
    'i': 'iìíỉĩị', 'o': 'oòóỏõọ', 'ô': 'ôồốổỗộ',
    'ơ': 'ơờớởỡợ', 'u': 'uùúủũụ', 'ư': 'ưừứửữự',
    'y': 'yỳýỷỹỵ', 'đ': 'đ'
  };
  var m = {};
  Object.keys(groups).forEach(function (base) {
    var chars = groups[base];
    for (var i = 0; i < chars.length; i++) {
      m[chars[i]] = base;
      m[chars[i].toUpperCase()] = base;
    }
  });
  return m;
})();
var V_UNITS = {
  'a': ['ㅏ'], 'ă': ['ㅏ'], 'â': ['ㅓ'], 'e': ['ㅔ'], 'ê': ['ㅔ'], 'i': ['ㅣ'], 'y': ['ㅣ'],
  'o': ['ㅓ'], 'ô': ['ㅗ'], 'ơ': ['ㅓ'], 'u': ['ㅜ'], 'ư': ['ㅡ'],
  'ai': ['ㅏ','ㅣ'], 'ao': ['ㅏ','ㅗ'], 'au': ['ㅏ','ㅜ'], 'ay': ['ㅏ','ㅣ'], 'âu': ['ㅓ','ㅜ'], 'ây': ['ㅓ','ㅣ'],
  'eo': ['ㅔ','ㅗ'], 'êu': ['ㅔ','ㅜ'], 'ia': ['ㅣ','ㅏ'], 'iê': ['ㅣ','ㅔ'], 'yê': ['ㅣ','ㅔ'],
  'iêu': ['ㅣ','ㅔ','ㅜ'], 'yêu': ['ㅣ','ㅔ','ㅜ'], 'iu': ['ㅣ','ㅜ'],
  'oa': ['ㅘ'], 'oă': ['ㅘ'], 'oe': ['ㅗ','ㅔ'], 'oai': ['ㅘ','ㅣ'], 'oay': ['ㅘ','ㅣ'], 'oao': ['ㅘ','ㅗ'],
  'oi': ['ㅓ','ㅣ'], 'ôi': ['ㅗ','ㅣ'], 'ơi': ['ㅓ','ㅣ'], 'oo': ['ㅗ'],
  'ua': ['ㅜ','ㅏ'], 'uă': ['ㅜ','ㅏ'], 'uâ': ['ㅜ','ㅓ'], 'uê': ['ㅞ'], 'ui': ['ㅜ','ㅣ'],
  'uô': ['ㅜ','ㅗ'], 'uôi': ['ㅜ','ㅗ','ㅣ'], 'uơ': ['ㅜ','ㅓ'], 'uy': ['ㅟ'], 'uya': ['ㅟ','ㅏ'],
  'uyê': ['ㅟ','ㅔ'], 'uây': ['ㅜ','ㅓ','ㅣ'],
  'ưa': ['ㅡ','ㅓ'], 'ưi': ['ㅡ','ㅣ'], 'ưu': ['ㅡ','ㅜ'],
  'ươ': ['ㅡ','ㅓ'], 'ươi': ['ㅡ','ㅓ','ㅣ'], 'ươu': ['ㅡ','ㅓ','ㅜ']
};
var CODAS = {'n':'ㄴ','nh':'ㄴ','m':'ㅁ','ng':'ㅇ','c':'ㄱ','ch':'ㅅ','p':'ㅂ','t':'ㅅ'};
var CODA_ORDER = ['ch','ng','nh','c','m','n','p','t',''];
var SINGLE_ONSET = {'b':'ㅂ','c':'ㄲ','h':'ㅎ','k':'ㄲ','l':'ㄹ','m':'ㅁ','n':'ㄴ','p':'ㅍ','q':'ㄲ','r':'ㄹ','s':'ㅅ','t':'ㄸ','v':'ㅂ','x':'ㅅ','f':'ㅍ','j':'ㅈ','w':'ㅇ','z':'ㅈ'};
var GLIDE_MERGE = {'ㅏ':'ㅑ','ㅐ':'ㅒ','ㅓ':'ㅕ','ㅔ':'ㅖ','ㅗ':'ㅛ','ㅜ':'ㅠ','ㅣ':'ㅣ'};
var QU_FIRST = {'a':'ㅘ','ă':'ㅘ','â':'ㅘ','e':'ㅙ','ê':'ㅙ','i':'ㅟ','y':'ㅟ','o':'ㅘ','ô':'ㅘ','ơ':'ㅝ','u':'ㅜ'};
var READING_WORDS = {'biết':'빗','nhé':'녜','nha':'냐','nhá':'냐','ngon':'응온','gì':'지','chi':'지','chị':'지','không':'콩','một':'못','nước':'느억','được':'드억','quá':'꽈','vậy':'버이','rồi':'로이','nhớ':'너','bạn':'반','tôi':'또이','em':'엠','anh':'안','ơi':'어이','ạ':'아','axit':'아싯','folic':'포릭','nilon':'니론','menu':'메뉴','wifi':'와이파이','cafe':'까페','internet':'인터넷','remote':'리모트'};

function hangulBlocks(cho, units, jong) {
  var out = '';
  var last = units.length - 1;
  for (var i = 0; i < units.length; i++) {
    var c = (i === 0) ? cho : 'ㅇ';
    var j = (i === last) ? jong : '';
    out += composeHangul(c, units[i], j);
  }
  return out;
}
function translitBase(base) {
  if (!base) return '';
  var n = base.length;
  var i = 0;
  var kind = 'normal';
  var cho = 'ㅇ';
  if (base.indexOf('ngh') === 0 && n > 3) { kind = 'ng'; cho = 'ㅇ'; i = 3; }
  else if (base.indexOf('ng') === 0 && n > 2) { kind = 'ng'; cho = 'ㅇ'; i = 2; }
  else if (base.indexOf('gi') === 0) {
    if (n === 2) { cho = 'ㅈ'; i = 1; }
    else if ('aăâeêoôơ'.indexOf(base.charAt(2)) >= 0) { kind = 'glide'; cho = 'ㅇ'; i = 2; }
    else { cho = 'ㅈ'; i = 2; }
  }
  else if (base.indexOf('qu') === 0 && n > 2) { kind = 'qu'; cho = 'ㄲ'; i = 2; }
  else if (base.indexOf('nh') === 0) { cho = 'ㄴ'; i = 2; }
  else if (base.indexOf('ch') === 0) { cho = 'ㅈ'; i = 2; }
  else if (base.indexOf('gh') === 0) { cho = 'ㄱ'; i = 2; }
  else if (base.indexOf('kh') === 0) { cho = 'ㅋ'; i = 2; }
  else if (base.indexOf('ph') === 0) { cho = 'ㅍ'; i = 2; }
  else if (base.indexOf('th') === 0) { cho = 'ㅌ'; i = 2; }
  else if (base.indexOf('tr') === 0) { cho = 'ㅉ'; i = 2; }
  else if (base.charAt(0) === 'đ') { cho = 'ㄷ'; i = 1; }
  else if (base.charAt(0) === 'd') { kind = 'glide'; cho = 'ㅇ'; i = 1; }
  else if (base.charAt(0) === 'g') {
    if (n > 1 && 'ieêy'.indexOf(base.charAt(1)) >= 0) { cho = 'ㅈ'; i = 1; }
    else { cho = 'ㄱ'; i = 1; }
  }
  else if (SINGLE_ONSET[base.charAt(0)]) { cho = SINGLE_ONSET[base.charAt(0)]; i = 1; }
  else { cho = 'ㅇ'; i = 0; }

  var rest = base.slice(i);
  if (!rest) return base;

  var best = null;
  for (var c = 0; c < CODA_ORDER.length; c++) {
    var coda = CODA_ORDER[c];
    var v;
    if (coda) {
      if (rest.slice(rest.length - coda.length) !== coda) continue;
      v = rest.slice(0, rest.length - coda.length);
    } else {
      v = rest;
    }
    if (V_UNITS[v] && (best === null || v.length > best[0].length)) best = [v, coda];
  }
  if (best === null) return base;
  var vowel = best[0];
  var coda2 = best[1];
  var units = V_UNITS[vowel].slice();
  var jong = CODAS[coda2] || '';

  if (kind === 'glide') {
    var u0 = units[0];
    if (u0 === 'ㅡ' && units.length >= 2 && units[1] === 'ㅓ') units = ['ㅣ'].concat(units.slice(1));
    else if (u0 === 'ㅡ') units = ['ㅠ'].concat(units.slice(1));
    else if (GLIDE_MERGE[u0]) units = [GLIDE_MERGE[u0]].concat(units.slice(1));
    else units = ['ㅣ'].concat(units);
    cho = 'ㅇ';
  }
  if (kind === 'ng') {
    if (units.length && units[0] === 'ㅡ') {
      units = units.slice(1);
      if (!units.length) return jong ? composeHangul('ㅇ', 'ㅡ', jong) : '응';
    }
    return '응' + hangulBlocks('ㅇ', units, jong);
  }
  if (kind === 'qu') {
    var w = QU_FIRST[vowel.charAt(0)];
    if (w) units[0] = w;
  }
  return hangulBlocks(cho, units, jong);
}
function vietToHangul(text) {
  if (!text) return '';
  var re = /[A-Za-zÀ-ỹĐđ]+|[0-9]+|[^A-Za-zÀ-ỹĐđ0-9]+/g;
  var toks = text.match(re) || [];
  var out = '';
  for (var i = 0; i < toks.length; i++) {
    var tok = toks[i];
    var low = tok.toLowerCase();
    if (READING_WORDS[low]) { out += READING_WORDS[low]; continue; }
    if (/^[A-Za-zÀ-ỹĐđ]+$/.test(tok)) {
      var base = '';
      for (var k = 0; k < tok.length; k++) {
        var ch = tok.charAt(k);
        base += (VI_NORM[ch] || ch.toLowerCase());
      }
      out += translitBase(base);
    } else {
      out += tok;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

/* ── 언어 감지 · 정규화 ── */
var HANGUL_RE = /[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]/;
var VI_CHAR_RE = /[ăâđêôơưĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/;
var VI_HINT_WORDS = ['khong','cam on','xin chao','chao','bao nhieu','toi','ban','cho','nha','nhe','duoc','gi','nay','khi','hom nay','ngay mai','bao lau','o dau','muon','can','co','di','an','uong','mua','gia','tien','thuoc','benh vien'];
function stripTones(s) {
  if (!s) return '';
  var out = '';
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    var c = VI_NORM[ch];
    if (c) out += (c === 'đ' ? 'd' : c);
    else out += ch.toLowerCase();
  }
  return out;
}
function detectLang(text) {
  var t = (text || '').replace(/^\s+|\s+$/g, '');
  if (!t) return 'ko';
  if (HANGUL_RE.test(t)) return 'ko';
  if (VI_CHAR_RE.test(t)) return 'vi';
  var norm = stripTones(t);
  var padded = ' ' + norm.replace(/[^a-z0-9?]+/g, ' ') + ' ';
  for (var i = 0; i < VI_HINT_WORDS.length; i++) {
    var w = VI_HINT_WORDS[i];
    if (padded.indexOf(' ' + w) >= 0 || (w.length > 2 && padded.indexOf(w) >= 0)) return 'vi';
  }
  if (/[a-z]/.test(norm)) return 'vi';
  return 'ko';
}
function normMatch(s) {
  var x = stripTones(s || '');
  x = x.replace(/[^0-9a-z가-힣]+/g, ' ');
  return x.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
}
function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function allowsDir(g, src) {
  var d = g.dir || 'both';
  if (d === 'both') return true;
  return d === (src + '2' + (src === 'ko' ? 'vi' : 'ko'));
}

/* ── 추천답변 규칙 (app.py와 같은 내용) ── */
var SUGGESTION_RULES = [
  {id:'price', keys:['bao nhieu','mac qua','dat','tien','ngan','nghin','dong','thoi lai','tra bang the','얼마','비싸','가격','결제','카드','현금','깎아','거스름돈'], chips:[
    {ko:'너무 비싸요, 조금 깎아 주세요', vi:'Mắc quá, bớt chút đi nha', tag:'가격'},
    {ko:'카드로 결제할 수 있어요?', vi:'Trả bằng thẻ được không?', tag:'결제'},
    {ko:'현금으로 낼게요', vi:'Tôi trả tiền mặt', tag:'결제'}
  ]},
  {id:'food', keys:['an ','mon','com','pho','bun','cay','ngo','uong','ca phe','menu','nuoc','do song','thit','rau','ban ','식당','음식','메뉴','맵','고수','주문','밥','국수','고기','날것','소고기'], chips:[
    {ko:'안 맵게 해 주세요', vi:'Làm ơn không cay', tag:'주문'},
    {ko:'고수는 많이 주세요', vi:'Cho nhiều ngò nha', tag:'주문'},
    {ko:'임신 중이라 날것과 소고기는 빼 주세요', vi:'Tôi đang mang thai, không ăn đồ sống và thịt bò', tag:'임신·식단'}
  ]},
  {id:'medical', keys:['thai','bau','kham','bac si','thuoc','sieu am','dau','benh vien','phong kham','임신','병원','약','검진','산부인과','임산부','초음파','진료','출혈','두통'], chips:[
    {ko:'임신 중입니다', vi:'Tôi đang mang thai', tag:'임신'},
    {ko:'이 약을 먹어도 되나요?', vi:'Thuốc này bà bầu uống được không?', tag:'복약'},
    {ko:'진료 예약하고 싶어요', vi:'Tôi muốn đặt lịch khám', tag:'예약'}
  ]},
  {id:'move', keys:['o dau','dung ','xe may','san bay','duong','어디','세워','택시','직진','주소','오른쪽','왼쪽','주유소'], chips:[
    {ko:'여기서 세워 주세요', vi:'Dừng ở đây', tag:'이동'},
    {ko:'얼마나 걸려요?', vi:'Mất bao lâu?', tag:'이동'},
    {ko:'지도로 보여 드릴게요', vi:'Tôi chỉ trên bản đồ cho anh xem', tag:'이동'}
  ]},
  {id:'time', keys:['may gio','khi nao','hom nay','ngay mai','mo cua','thoi gian','언제','오늘','내일','몇 시','시간'], chips:[
    {ko:'지금 바로 가능해요?', vi:'Bây giờ làm được không?', tag:'시간'},
    {ko:'내일 다시 올게요', vi:'Mai tôi quay lại', tag:'시간'},
    {ko:'몇 시까지 해요?', vi:'Mở đến mấy giờ?', tag:'시간'}
  ]},
  {id:'greet', keys:['cam on','xin chao','chao','xin loi','감사','안녕','죄송','고맙'], chips:[
    {ko:'천만에요', vi:'Không có gì', tag:'인사'},
    {ko:'다음에 또 뵙겠습니다', vi:'Hẹn gặp lại lần sau', tag:'인사'},
    {ko:'친절하게 도와주셔서 감사합니다', vi:'Cảm ơn anh đã giúp đỡ', tag:'인사'}
  ]}
];
var GENERIC_CHIPS = [
  {ko:'네, 알겠어요', vi:'Vâng, tôi hiểu rồi', tag:'대답'},
  {ko:'잠시만요', vi:'Chờ tôi một chút', tag:'대답'},
  {ko:'다시 한 번 말해 주세요', vi:'Nói lại giúp tôi lần nữa', tag:'대답'},
  {ko:'천천히 말해 주세요', vi:'Nói chậm thôi', tag:'대답'}
];
function buildSuggestions(sourceText, translation) {
  var hay = ' ' + normMatch((sourceText || '') + ' ' + (translation || '')) + ' ';
  var picked = [];
  var seen = {};
  for (var i = 0; i < SUGGESTION_RULES.length && picked.length < 3; i++) {
    var rule = SUGGESTION_RULES[i];
    var hit = false;
    for (var j = 0; j < rule.keys.length; j++) {
      var k = rule.keys[j];
      var isKo = /[가-힣]/.test(k);
      var kn = isKo ? k : normMatch(k);
      if (!kn) continue;
      if (isKo ? (hay.indexOf(kn) >= 0) : (hay.indexOf(' ' + kn) >= 0)) { hit = true; break; }
    }
    if (hit) {
      for (var c = 0; c < rule.chips.length && picked.length < 3; c++) {
        var chip = rule.chips[c];
        if (!seen[chip.ko]) { picked.push(chip); seen[chip.ko] = true; }
      }
    }
  }
  for (var g = 0; g < GENERIC_CHIPS.length && picked.length < 3; g++) {
    var gc = GENERIC_CHIPS[g];
    if (!seen[gc.ko]) { picked.push(gc); seen[gc.ko] = true; }
  }
  return picked.slice(0, 3);
}


/* ── 용어집 (서버) — app.py의 규칙을 그대로 옮김 ── */
var COMBO_SKIP_IDS = { i08: true, i09: true };

export function effectiveGlossary(items) {
  var fallback = function () {
    return DEFAULT_GLOSSARY.map(function (g) { return Object.assign({}, g); });
  };
  if (!Array.isArray(items) || !items.length) return fallback();
  var out = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it || typeof it !== 'object') continue;
    var ko = String(it.ko == null ? '' : it.ko).replace(/^\s+|\s+$/g, '');
    var vi = String(it.vi == null ? '' : it.vi).replace(/^\s+|\s+$/g, '');
    if (!ko && !vi) continue;
    var dir = (it.dir === 'ko2vi' || it.dir === 'vi2ko') ? it.dir : 'both';
    var prio = parseInt(it.prio, 10);
    if (!prio) prio = 2;
    out.push({
      id: String(it.id || ('x' + i)),
      cat: String(it.cat || '사용자'),
      ko: ko,
      vi: vi,
      dir: dir,
      prio: prio,
      avoid: String(it.avoid == null ? '' : it.avoid).replace(/^\s+|\s+$/g, ''),
      note: String(it.note == null ? '' : it.note)
    });
  }
  return out.length ? out : fallback();
}

export function isKoViPair(a, b) {
  return (a === 'ko' && b === 'vi') || (a === 'vi' && b === 'ko');
}

function hasViPhrase(haystackNorm, needleNorm) {
  if (!needleNorm) return false;
  return (' ' + haystackNorm + ' ').indexOf(' ' + needleNorm + ' ') >= 0;
}

function replaceViPhrase(text, oldPhrase, newPhrase) {
  if (!oldPhrase || !newPhrase || String(oldPhrase).toLowerCase() === String(newPhrase).toLowerCase()) {
    return { text: text, count: 0 };
  }
  var re = new RegExp('(^|[^A-Za-z\\u00C0-\\u1EF9])' + escapeRe(oldPhrase) + '(?=[^A-Za-z\\u00C0-\\u1EF9]|$)', 'gi');
  var count = 0;
  var out = String(text).replace(re, function (m, p1) {
    count++;
    var rep = newPhrase;
    // 문장 맨 앞에서 바뀌면 첫 글자를 대문자로(예: "Bãi đậu xe…" → "Gửi xe…")
    if (p1 === '' && m && m.charAt(0) === m.charAt(0).toUpperCase() && m.charAt(0) !== m.charAt(0).toLowerCase()) {
      rep = rep.charAt(0).toUpperCase() + rep.slice(1);
    }
    return p1 + rep;
  });
  return { text: out, count: count };
}

export function glossaryExact(text, src, dst, glossary) {
  var n = normMatch(text);
  if (!n) return null;
  var sorted = glossary.slice().sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
  for (var i = 0; i < sorted.length; i++) {
    var g = sorted[i];
    if (!allowsDir(g, src)) continue;
    var a = (src === 'ko') ? g.ko : g.vi;
    var b = (src === 'ko') ? g.vi : g.ko;
    if (a && b && normMatch(a) === n) return { entry: g, translation: b };
  }
  return null;
}

export function glossaryHints(text, src, glossary, limit) {
  var out = [];
  var max = limit || 6;
  var sorted = glossary.slice().sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
  var koHay = String(text || '').toLowerCase();
  var viHay = normMatch(text);
  for (var i = 0; i < sorted.length; i++) {
    var g = sorted[i];
    if (!allowsDir(g, src)) continue;
    if (src === 'ko') {
      var raw = String(g.ko || '');
      var term = raw.split('(')[0].replace(/^\s+|\s+$/g, '');
      if (term.length < 2 || raw.indexOf('(') >= 0) continue;
      if (koHay.indexOf(term.toLowerCase()) >= 0) {
        out.push({ term: term, prefer: g.vi || '', note: g.note || '', id: g.id });
      }
    } else {
      var vt = normMatch(g.vi || '');
      if (vt.length < 2) continue;
      if (hasViPhrase(viHay, vt)) {
        out.push({ term: g.vi || '', prefer: g.ko || '', note: g.note || '', id: g.id });
      }
    }
    if (out.length >= max) break;
  }
  return out;
}

export function glossaryPostCorrect(translation, src, dst, glossary) {
  var corrections = [];
  var out = translation || '';
  if (!out) return { text: out, corrections: corrections };
  var sorted = glossary.slice().sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
  for (var i = 0; i < sorted.length; i++) {
    var g = sorted[i];
    if (!allowsDir(g, src)) continue;
    // avoid는 쉼표로 여러 표기를 둘 수 있다(예: "đỗ xe, bãi đậu xe, đậu xe") — 긴 표기부터 바꾼다
    var avoids = String(g.avoid || '').split(',').map(function (x) { return x.replace(/^\s+|\s+$/g, ''); })
      .filter(function (x) { return !!x; })
      .sort(function (a, b) { return b.length - a.length; });
    if (!avoids.length) continue;
    var prefer = (dst === 'vi') ? g.vi : g.ko;
    if (!prefer) continue;
    if (dst === 'vi') {
      var pn = normMatch(prefer);
      for (var a = 0; a < avoids.length; a++) {
        if (pn && hasViPhrase(normMatch(out), pn)) break;
        var r = replaceViPhrase(out, avoids[a], prefer);
        if (r.count) {
          out = r.text;
          corrections.push({ from: avoids[a], to: prefer, id: g.id });
        }
      }
    } else {
      var preferKo = String(prefer).split('(')[0].replace(/^\s+|\s+$/g, '') || String(prefer);
      if (preferKo && out.indexOf(preferKo) >= 0) continue;
      for (var k = 0; k < avoids.length; k++) {
        if (out.indexOf(avoids[k]) >= 0) {
          out = out.split(avoids[k]).join(preferKo);
          corrections.push({ from: avoids[k], to: preferKo, id: g.id });
        }
      }
    }
  }
  return { text: out, corrections: corrections };
}

export function offlineTranslate(text, src, dst, glossary) {
  var hit = glossaryExact(text, src, dst, glossary);
  if (hit) return { text: hit.translation, engine: 'glossary', note: '', used: [hit.entry] };
  var out = text;
  var used = [];
  if (src === 'ko') {
    var koList = glossary.slice().sort(function (a, b) { return String(b.ko || '').length - String(a.ko || '').length; });
    for (var k = 0; k < koList.length; k++) {
      var g = koList[k];
      if (!allowsDir(g, 'ko') || COMBO_SKIP_IDS[g.id]) continue;
      var a = String(g.ko || '').split('(')[0].replace(/^\s+|\s+$/g, '');
      var b = g.vi || '';
      if (a.length >= 2 && b && out.indexOf(a) >= 0) {
        out = out.split(a).join(b);
        used.push({ term: a, prefer: b });
      }
    }
  } else {
    var viList = glossary.slice().sort(function (a, b) { return String(b.vi || '').length - String(a.vi || '').length; });
    for (var v = 0; v < viList.length; v++) {
      var gv = viList[v];
      if (!allowsDir(gv, 'vi') || COMBO_SKIP_IDS[gv.id]) continue;
      var phrase = String(gv.vi || '').replace(/^\s+|\s+$/g, '');
      var kor = gv.ko || '';
      if (phrase.length >= 2 && kor) {
        var r = replaceViPhrase(out, phrase, kor);
        if (r.count) {
          out = r.text;
          used.push({ term: phrase, prefer: kor });
        }
      }
    }
  }
  if (used.length && out.replace(/^\s+|\s+$/g, '') !== String(text).replace(/^\s+|\s+$/g, '')) {
    return {
      text: out,
      engine: 'offline',
      note: '오프라인 용어집 조합 결과예요. 문장 다듬기는 온라인 연결 후 재번역해 주세요.',
      used: used
    };
  }
  return {
    text: text,
    engine: 'offline',
    note: '번역 서버에 연결하지 못했고 용어집에서 일치하는 표현을 찾지 못해 원문을 그대로 표시합니다.',
    used: []
  };
}

export function buildReading(text, trans, src, dst) {
  if (dst === 'vi') return { reading: vietToHangul(trans), readingOf: 'translation' };
  if (src === 'vi') return { reading: vietToHangul(text), readingOf: 'source' };
  return { reading: '', readingOf: '' };
}

export function engineLabel(engine) {
  return ENGINE_LABEL[engine] || ENGINE_LABEL.offline;
}

export const ENGINE_LABEL = {
  online: '온라인 번역',
  glossary: '용어집 일치',
  offline: '오프라인 폴백',
  same: '원문 그대로'
};
export const READING_LABEL = '읽기 보조';
export const READING_NOTE = '표준 철자 기반 규칙 독음(남부 예사소리·압축) — 실제 발화·억양과 다를 수 있어요';
export {
  detectLang,
  stripTones,
  normMatch,
  allowsDir,
  vietToHangul,
  buildSuggestions,
  escapeRe
};
