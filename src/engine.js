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
  {
    "id": "price",
    "keys": [
      "bao nhieu",
      "mac qua",
      "dat qua",
      "gia bao nhieu",
      "het bao nhieu",
      "tra bang the",
      "tien mat",
      "thanh toan",
      "hoa don",
      "thoi lai",
      "giam gia",
      "bot chut",
      "quet ma",
      "=qr",
      "얼마",
      "비싸",
      "가격",
      "결제",
      "카드",
      "현금",
      "깎아",
      "거스름돈",
      "영수증",
      "할인",
      "계산서"
    ],
    "chips": [
      {
        "ko": "너무 비싸요, 조금 깎아 주세요",
        "vi": "Mắc quá, bớt chút đi nha",
        "tag": "가격"
      },
      {
        "ko": "모두 얼마예요?",
        "vi": "Tất cả bao nhiêu tiền vậy?",
        "tag": "가격"
      },
      {
        "ko": "카드로 결제할 수 있어요?",
        "vi": "Trả bằng thẻ được không?",
        "tag": "결제"
      },
      {
        "ko": "QR로 결제할게요",
        "vi": "Tôi quét mã QR trả nha",
        "tag": "결제"
      },
      {
        "ko": "현금으로 낼게요",
        "vi": "Tôi trả tiền mặt nha",
        "tag": "결제"
      },
      {
        "ko": "영수증 주세요",
        "vi": "Cho tôi xin hóa đơn nha",
        "tag": "영수증"
      }
    ]
  },
  {
    "id": "food",
    "keys": [
      "nha hang",
      "quan an",
      "mon an",
      "an gi",
      "an com",
      "goi mon",
      "goi them",
      "them mon",
      "them phan",
      "khong cay",
      "it cay",
      "cay qua",
      "do cay",
      "rau ngo",
      "=ngo",
      "dung cho ngo",
      "cho nhieu ngo",
      "do song",
      "thit song",
      "thit bo",
      "mang thai",
      "mang ve",
      "tinh tien",
      "=menu",
      "pho bo",
      "pho ga",
      "bun bo",
      "bun cha",
      "com tam",
      "nuong",
      "식당",
      "음식",
      "메뉴",
      "맵게",
      "덜 맵",
      "안 맵",
      "고수",
      "주문",
      "포장",
      "날것",
      "소고기",
      "익혀",
      "국수",
      "쌀국수",
      "식사",
      "점심",
      "저녁",
      "추가 주문",
      "반찬",
      "구이"
    ],
    "chips": [
      {
        "ko": "안 맵게 해 주세요",
        "vi": "Làm ơn không cay",
        "tag": "주문"
      },
      {
        "ko": "고수는 빼 주세요",
        "vi": "Đừng cho ngò nha",
        "tag": "주문"
      },
      {
        "ko": "임신 중이라 날것과 소고기는 빼 주세요",
        "vi": "Tôi đang mang thai, không ăn đồ sống và thịt bò",
        "tag": "임신·식단"
      },
      {
        "ko": "이거 포장해 주세요",
        "vi": "Cho tôi mang về nha",
        "tag": "포장"
      },
      {
        "ko": "하나 더 주문할게요",
        "vi": "Cho tôi gọi thêm một phần nha",
        "tag": "추가"
      },
      {
        "ko": "계산할게요",
        "vi": "Tính tiền giúp tôi nha",
        "tag": "계산"
      }
    ]
  },
  {
    "id": "cafe",
    "keys": [
      "ca phe",
      "cafe",
      "quan nuoc",
      "quan cafe",
      "tra sua",
      "tra dao",
      "tra xanh",
      "nuoc ep",
      "sinh to",
      "it da",
      "nhieu da",
      "khong da",
      "nuoc da",
      "it duong",
      "it ngot",
      "dung ngot",
      "wifi",
      "mat khau",
      "o cam",
      "cap dien",
      "mang di",
      "uong o day",
      "=latte",
      "카페",
      "커피",
      "라떼",
      "차가운",
      "아이스",
      "얼음",
      "당도",
      "덜 달",
      "달지 않",
      "와이파이",
      "콘센트",
      "주스",
      "스무디",
      "테이크아웃",
      "매장에서"
    ],
    "chips": [
      {
        "ko": "얼음 적게 주세요",
        "vi": "Cho ít đá nha",
        "tag": "음료"
      },
      {
        "ko": "덜 달게 해 주세요",
        "vi": "Làm ít đường thôi nha",
        "tag": "음료"
      },
      {
        "ko": "테이크아웃으로 주세요",
        "vi": "Cho tôi mang về nha",
        "tag": "포장"
      },
      {
        "ko": "매장에서 마실게요",
        "vi": "Tôi uống ở đây nha",
        "tag": "매장"
      },
      {
        "ko": "와이파이 비밀번호가 뭐예요?",
        "vi": "Mật khẩu wifi là gì vậy?",
        "tag": "시설"
      },
      {
        "ko": "콘센트 있는 자리로 주세요",
        "vi": "Cho tôi chỗ có ổ cắm nha",
        "tag": "시설"
      }
    ]
  },
  {
    "id": "medical",
    "keys": [
      "mang thai",
      "ba bau",
      "co bau",
      "kham benh",
      "kham thai",
      "bac si",
      "benh vien",
      "phong kham",
      "sieu am",
      "xet nghiem",
      "toa thuoc",
      "don thuoc",
      "=thuoc",
      "trieu chung",
      "dau bung",
      "dau dau",
      "bi dau",
      "ra huyet",
      "dat lich kham",
      "san phu khoa",
      "phu san",
      "thai ky",
      "=sot",
      "tiem phong",
      "임신",
      "임산부",
      "산부인과",
      "병원",
      "약국",
      "처방",
      "진료",
      "검진",
      "초음파",
      "증상",
      "두통",
      "복통",
      "출혈",
      "복약",
      "태아",
      "출산",
      "약을",
      "아파요",
      "열이 나",
      "임신부"
    ],
    "chips": [
      {
        "ko": "임신 중입니다",
        "vi": "Tôi đang mang thai",
        "tag": "임신"
      },
      {
        "ko": "이 약을 먹어도 되나요?",
        "vi": "Thuốc này bà bầu uống được không?",
        "tag": "복약"
      },
      {
        "ko": "진료 예약하고 싶어요",
        "vi": "Tôi muốn đặt lịch khám",
        "tag": "예약"
      },
      {
        "ko": "오늘 예약한 사람입니다",
        "vi": "Tôi có hẹn khám hôm nay",
        "tag": "예약"
      },
      {
        "ko": "여기 아파요",
        "vi": "Tôi bị đau ở đây",
        "tag": "증상"
      },
      {
        "ko": "처방전 주세요",
        "vi": "Cho tôi xin toa thuốc nha",
        "tag": "처방"
      }
    ]
  },
  {
    "id": "move",
    "keys": [
      "o dau",
      "di the nao",
      "den do bang cach nao",
      "cho toi di",
      "dia chi",
      "dung o day",
      "cho toi xuong",
      "quay phai",
      "re phai",
      "quay trai",
      "re trai",
      "di thang",
      "di them",
      "gui xe",
      "dau xe",
      "bai do",
      "tai xe",
      "=taxi",
      "grab",
      "san bay",
      "bao lau",
      "duong pho",
      "tren duong",
      "ben xe",
      "xe bus",
      "xe khach",
      "택시",
      "그랩",
      "세워",
      "주소",
      "직진",
      "오른쪽",
      "왼쪽",
      "주차",
      "목적지",
      "지도",
      "어디",
      "데려다",
      "공항",
      "걸려요",
      "출발",
      "도착"
    ],
    "chips": [
      {
        "ko": "여기서 세워 주세요",
        "vi": "Dừng ở đây nha",
        "tag": "이동"
      },
      {
        "ko": "얼마나 걸려요?",
        "vi": "Mất bao lâu?",
        "tag": "이동"
      },
      {
        "ko": "지도로 보여 드릴게요",
        "vi": "Tôi chỉ trên bản đồ cho anh xem nha",
        "tag": "이동"
      },
      {
        "ko": "이 주소로 가 주세요",
        "vi": "Cho tôi đi địa chỉ này nha",
        "tag": "택시"
      },
      {
        "ko": "여기 주차할 수 있어요?",
        "vi": "Chỗ này gửi xe được không?",
        "tag": "주차"
      },
      {
        "ko": "오른쪽으로 가 주세요",
        "vi": "Rẽ phải nha",
        "tag": "이동"
      }
    ]
  },
  {
    "id": "housing",
    "keys": [
      "thue nha",
      "thue can ho",
      "thue phong",
      "can ho",
      "tien thue",
      "tien coc",
      "dat coc",
      "phi quan ly",
      "quan ly",
      "dien nuoc",
      "tien dien",
      "tien nuoc",
      "hop dong",
      "xem nha",
      "xem can ho",
      "chu nha",
      "phong ngu",
      "phong khach",
      "may tang",
      "thang may",
      "ban giao",
      "dien tich",
      "gia thue",
      "moi gioi",
      "can ban",
      "=chung cu",
      "월세",
      "보증금",
      "관리비",
      "전기세",
      "전기요금",
      "수도세",
      "전기·수도",
      "계약",
      "임대",
      "아파트",
      "원룸",
      "임장",
      "층수",
      "집 보여",
      "입주",
      "중개",
      "전세"
    ],
    "chips": [
      {
        "ko": "월세 얼마예요?",
        "vi": "Tiền thuê một tháng bao nhiêu?",
        "tag": "월세"
      },
      {
        "ko": "관리비 포함인가요?",
        "vi": "Đã bao gồm phí quản lý chưa?",
        "tag": "관리비"
      },
      {
        "ko": "보증금은 얼마예요?",
        "vi": "Tiền cọc là bao nhiêu vậy?",
        "tag": "보증금"
      },
      {
        "ko": "전기·수도세 별도예요?",
        "vi": "Tiền điện nước tính riêng hả?",
        "tag": "공과금"
      },
      {
        "ko": "집 좀 보여 주세요",
        "vi": "Cho tôi xem nhà nha",
        "tag": "임장"
      },
      {
        "ko": "계약서 주세요",
        "vi": "Cho tôi xin hợp đồng nha",
        "tag": "계약"
      }
    ]
  },
  {
    "id": "bike",
    "keys": [
      "xe may",
      "sh160",
      "do xang",
      "=xang",
      "binh xang",
      "dau may",
      "thay dau",
      "nhot dau",
      "kiem tra xe",
      "rua xe",
      "sua xe",
      "thang xe",
      "phanh",
      "vo xe",
      "banh xe",
      "bom banh",
      "gui xe may",
      "sua chua",
      "xe tay ga",
      "오토바이",
      "주유",
      "기름 넣",
      "엔진오일",
      "오일 갈",
      "정비",
      "타이어",
      "브레이크",
      "세차",
      "바이크",
      "SH160",
      "배터리"
    ],
    "chips": [
      {
        "ko": "주유 가득 넣어 주세요",
        "vi": "Đổ đầy bình xăng giúp tôi nha",
        "tag": "주유"
      },
      {
        "ko": "엔진오일 갈아 주세요",
        "vi": "Thay dầu máy giúp tôi nha",
        "tag": "정비"
      },
      {
        "ko": "타이어 확인해 주세요",
        "vi": "Kiểm tra vỏ xe giúp tôi nha",
        "tag": "정비"
      },
      {
        "ko": "브레이크 확인해 주세요",
        "vi": "Kiểm tra thắng xe giúp tôi nha",
        "tag": "정비"
      },
      {
        "ko": "세차해 주세요",
        "vi": "Rửa xe giúp tôi nha",
        "tag": "세차"
      },
      {
        "ko": "오토바이 여기 세워도 돼요?",
        "vi": "Tôi gửi xe máy ở đây được không?",
        "tag": "주차"
      }
    ]
  },
  {
    "id": "hotel",
    "keys": [
      "khach san",
      "nhan phong",
      "tra phong",
      "check in",
      "check out",
      "checkin",
      "checkout",
      "buoi sang",
      "an sang",
      "=khan",
      "don phong",
      "gui hanh ly",
      "hanh ly",
      "phong tam",
      "dat phong",
      "dieu hoa",
      "may lanh",
      "khach san",
      "호텔",
      "체크인",
      "체크아웃",
      "조식",
      "수건",
      "객실",
      "짐 보관",
      "짐 맡",
      "방 청소",
      "숙소",
      "예약했는",
      "트윈",
      "더블"
    ],
    "chips": [
      {
        "ko": "체크인하고 싶어요",
        "vi": "Tôi muốn nhận phòng",
        "tag": "체크인"
      },
      {
        "ko": "체크아웃은 몇 시예요?",
        "vi": "Mấy giờ trả phòng vậy?",
        "tag": "체크아웃"
      },
      {
        "ko": "조식은 몇 시예요?",
        "vi": "Bữa sáng mấy giờ vậy?",
        "tag": "조식"
      },
      {
        "ko": "수건 하나 더 주세요",
        "vi": "Cho tôi thêm một cái khăn nha",
        "tag": "비품"
      },
      {
        "ko": "방 청소해 주세요",
        "vi": "Dọn phòng giúp tôi nha",
        "tag": "청소"
      },
      {
        "ko": "짐 좀 맡길 수 있어요?",
        "vi": "Tôi gửi hành lý ở đây được không?",
        "tag": "짐 보관"
      }
    ]
  },
  {
    "id": "bank",
    "keys": [
      "ngan hang",
      "vietcombank",
      "lam the atm",
      "mo the",
      "nhan the",
      "chuyen tien",
      "chuyen khoan",
      "doi tien",
      "so du",
      "ma pin",
      "rut tien",
      "nap tien",
      "mo tai khoan",
      "tai khoan",
      "lai suat",
      "ty gia",
      "the atm",
      "=atm",
      "은행",
      "비엣콤",
      "카드 받",
      "송금",
      "환전",
      "잔액",
      "계좌",
      "출금",
      "입금",
      "ATM",
      "카드 비밀번호",
      "환율"
    ],
    "chips": [
      {
        "ko": "카드 받으러 왔어요",
        "vi": "Tôi đến lấy thẻ",
        "tag": "카드"
      },
      {
        "ko": "송금하고 싶어요",
        "vi": "Tôi muốn chuyển tiền",
        "tag": "송금"
      },
      {
        "ko": "환전할 수 있어요?",
        "vi": "Tôi đổi tiền được không?",
        "tag": "환전"
      },
      {
        "ko": "잔액 확인하고 싶어요",
        "vi": "Tôi muốn kiểm tra số dư",
        "tag": "잔액"
      },
      {
        "ko": "PIN을 잊어버렸어요",
        "vi": "Tôi quên mã PIN rồi",
        "tag": "PIN"
      },
      {
        "ko": "계좌를 만들고 싶어요",
        "vi": "Tôi muốn mở tài khoản",
        "tag": "계좌"
      }
    ]
  },
  {
    "id": "shopping",
    "keys": [
      "sieu thi",
      "mua sam",
      "=shopee",
      "=lazada",
      "kich thuoc",
      "=size",
      "mau khac",
      "=mau",
      "cai boc",
      "=boc",
      "doi hang",
      "tra hang",
      "mua them",
      "san pham",
      "khuyen mai",
      "=sale",
      "tap hoa",
      "cua hang",
      "mua o cho",
      "마트",
      "시장",
      "쇼피",
      "사이즈",
      "색상",
      "다른 색",
      "봉투",
      "교환",
      "구매",
      "장보기",
      "상품",
      "세일",
      "편의점"
    ],
    "chips": [
      {
        "ko": "다른 사이즈 있어요?",
        "vi": "Có size khác không?",
        "tag": "사이즈"
      },
      {
        "ko": "다른 색 있어요?",
        "vi": "Có màu khác không?",
        "tag": "색상"
      },
      {
        "ko": "봉투 하나 주세요",
        "vi": "Cho tôi một cái bọc nha",
        "tag": "봉투"
      },
      {
        "ko": "이거 교환하고 싶어요",
        "vi": "Tôi muốn đổi món này",
        "tag": "교환"
      },
      {
        "ko": "환불할 수 있어요?",
        "vi": "Tôi trả lại hàng được không?",
        "tag": "환불"
      },
      {
        "ko": "같은 거 하나 더 주세요",
        "vi": "Cho tôi thêm một cái nữa nha",
        "tag": "구매"
      }
    ]
  },
  {
    "id": "delivery",
    "keys": [
      "giao hang",
      "ship hang",
      "=ship",
      "nhan hang",
      "goi hang",
      "don hang",
      "kien hang",
      "truoc cua",
      "o sanh",
      "=lobby",
      "goi dien",
      "chua nhan duoc",
      "bao gio toi",
      "khi nao toi",
      "=shipper",
      "giao chua",
      "ship chua",
      "배달",
      "택배",
      "문 앞",
      "로비",
      "도착하면",
      "전화해 주",
      "안 왔어요",
      "기사님",
      "수령",
      "배송",
      "주문한 거",
      "픽업"
    ],
    "chips": [
      {
        "ko": "문 앞에 놓아 주세요",
        "vi": "Để trước cửa giúp tôi nha",
        "tag": "배달"
      },
      {
        "ko": "로비에 놓아 주세요",
        "vi": "Để ở sảnh giúp tôi nha",
        "tag": "배달"
      },
      {
        "ko": "도착하면 전화해 주세요",
        "vi": "Tới rồi gọi cho tôi nha",
        "tag": "연락"
      },
      {
        "ko": "언제 도착해요?",
        "vi": "Bao lâu nữa thì tới vậy?",
        "tag": "시간"
      },
      {
        "ko": "아직 안 왔어요",
        "vi": "Tôi chưa nhận được hàng",
        "tag": "늦음"
      },
      {
        "ko": "제 물건이에요",
        "vi": "Đây là hàng của tôi",
        "tag": "수령"
      }
    ]
  },
  {
    "id": "telecom",
    "keys": [
      "=sim",
      "esim",
      "e-sim",
      "dang ky sim",
      "nap data",
      "nap tien",
      "goi data",
      "mat khau wifi",
      "wifi",
      "song yeu",
      "khong co song",
      "nghe khong ro",
      "cuoc goi",
      "nha mang",
      "viettel",
      "kich hoat",
      "4g",
      "5g",
      "dang ky",
      "유심",
      "이심",
      "데이터",
      "충전",
      "와이파이",
      "통화 품질",
      "통화가",
      "신호",
      "통신사",
      "비엣텔",
      "개통",
      "eSIM"
    ],
    "chips": [
      {
        "ko": "유심 등록하고 싶어요",
        "vi": "Tôi muốn đăng ký SIM",
        "tag": "유심"
      },
      {
        "ko": "이 eSIM 쓸 수 있어요?",
        "vi": "eSIM này dùng được không?",
        "tag": "eSIM"
      },
      {
        "ko": "데이터 충전할게요",
        "vi": "Tôi muốn nạp thêm data",
        "tag": "데이터"
      },
      {
        "ko": "잔액 충전해 주세요",
        "vi": "Nạp tiền điện thoại giúp tôi nha",
        "tag": "충전"
      },
      {
        "ko": "와이파이 비밀번호 알려 주세요",
        "vi": "Cho tôi xin mật khẩu wifi nha",
        "tag": "와이파이"
      },
      {
        "ko": "통화가 잘 안 돼요",
        "vi": "Gọi điện nghe không rõ",
        "tag": "통화 품질"
      }
    ]
  },
  {
    "id": "time",
    "keys": [
      "may gio",
      "khi nao",
      "bao gio",
      "hom nay",
      "ngay mai",
      "mo cua",
      "dong cua",
      "thoi gian",
      "=gio",
      "=hen",
      "doi lai",
      "cho bao lau",
      "lat nua",
      "sang mai",
      "chieu nay",
      "toi nay",
      "bao lau",
      "몇 시",
      "언제",
      "오늘",
      "내일",
      "영업시간",
      "몇 시까지",
      "시간 바꿀",
      "기다려",
      "기다리",
      "예약 시간",
      "일주일",
      "모레",
      "오전",
      "오후",
      "언제까지"
    ],
    "chips": [
      {
        "ko": "지금 바로 가능해요?",
        "vi": "Bây giờ làm được không?",
        "tag": "시간"
      },
      {
        "ko": "내일 다시 올게요",
        "vi": "Mai tôi quay lại nha",
        "tag": "시간"
      },
      {
        "ko": "몇 시까지 해요?",
        "vi": "Mở đến mấy giờ vậy?",
        "tag": "영업시간"
      },
      {
        "ko": "예약 시간 바꿀 수 있어요?",
        "vi": "Tôi đổi giờ hẹn được không?",
        "tag": "예약변경"
      },
      {
        "ko": "얼마나 기다려야 해요?",
        "vi": "Phải chờ bao lâu vậy?",
        "tag": "기다림"
      },
      {
        "ko": "10분만 기다려 주세요",
        "vi": "Chờ tôi 10 phút nha",
        "tag": "기다림"
      }
    ]
  },
  {
    "id": "problem",
    "keys": [
      "khong duoc",
      "bi hu",
      "=hu",
      "hang hong",
      "hong roi",
      "bi loi",
      "bao loi",
      "goi nham",
      "lam sai",
      "=huy",
      "hoan tien",
      "khieu nai",
      "tiep nhan",
      "khong nhan duoc",
      "kiem tra lai",
      "that lac",
      "su co",
      "nguoi phu trach",
      "doi tra",
      "khong hai long",
      "고장",
      "취소",
      "환불",
      "오주문",
      "잘못",
      "문제",
      "다시 확인",
      "확인해 주",
      "사진 보여",
      "담당자",
      "불편",
      "안 돼요",
      "안돼요",
      "환불해",
      "교환해"
    ],
    "chips": [
      {
        "ko": "이거 고장 났어요",
        "vi": "Cái này bị hư rồi",
        "tag": "문제"
      },
      {
        "ko": "주문이 잘못됐어요",
        "vi": "Tôi bị gọi nhầm món rồi",
        "tag": "오주문"
      },
      {
        "ko": "취소하고 싶어요",
        "vi": "Tôi muốn hủy",
        "tag": "취소"
      },
      {
        "ko": "환불해 주세요",
        "vi": "Cho tôi hoàn tiền nha",
        "tag": "환불"
      },
      {
        "ko": "다시 확인해 주세요",
        "vi": "Kiểm tra lại giúp tôi nha",
        "tag": "확인"
      },
      {
        "ko": "담당자 바꿔 주세요",
        "vi": "Cho tôi gặp người phụ trách nha",
        "tag": "요청"
      }
    ]
  },
  {
    "id": "greet",
    "keys": [
      "cam on",
      "xin chao",
      "=chao",
      "xin loi",
      "khong co gi",
      "hen gap lai",
      "tam biet",
      "chuc mung",
      "chuc ngon",
      "tot bung",
      "nhiet tinh",
      "giup do",
      "cam phien",
      "xin phep",
      "chao ban",
      "chao anh",
      "chao chi",
      "=dep",
      "감사",
      "고맙",
      "안녕",
      "죄송",
      "미안",
      "천만에요",
      "환영",
      "잘 부탁",
      "또 뵙",
      "친절",
      "사과",
      "고생하"
    ],
    "chips": [
      {
        "ko": "천만에요",
        "vi": "Không có gì đâu",
        "tag": "인사"
      },
      {
        "ko": "정말 감사합니다",
        "vi": "Cảm ơn anh nhiều nha",
        "tag": "감사"
      },
      {
        "ko": "죄송합니다",
        "vi": "Xin lỗi anh nha",
        "tag": "사과"
      },
      {
        "ko": "친절하게 도와주셔서 감사합니다",
        "vi": "Cảm ơn anh đã giúp đỡ nhiệt tình",
        "tag": "감사"
      },
      {
        "ko": "다음에 또 뵙겠습니다",
        "vi": "Hẹn gặp lại lần sau nha",
        "tag": "작별"
      },
      {
        "ko": "잘 부탁드립니다",
        "vi": "Mong anh giúp đỡ nha",
        "tag": "인사"
      }
    ]
  },
  {
    "id": "smalltalk",
    "keys": [
      "thoi tiet",
      "troi dep",
      "troi nong",
      "troi mua",
      "chup hinh",
      "chup anh",
      "=hinh",
      "=que",
      "den tu",
      "han quoc",
      "nguoi han",
      "tot bung",
      "de thuong",
      "vui qua",
      "=dep",
      "xinh qua",
      "사진",
      "날씨",
      "고향",
      "한국에서",
      "한국 사람",
      "칭찬",
      "예뻐",
      "멋있",
      "친절하시",
      "반가워",
      "취미",
      "나이",
      "어디 출신"
    ],
    "chips": [
      {
        "ko": "사진 찍어도 돼요?",
        "vi": "Tôi chụp hình được không?",
        "tag": "사진"
      },
      {
        "ko": "같이 사진 찍어요",
        "vi": "Mình chụp chung một tấm nha",
        "tag": "사진"
      },
      {
        "ko": "날씨 좋네요",
        "vi": "Trời đẹp quá ha",
        "tag": "날씨"
      },
      {
        "ko": "정말 친절하시네요",
        "vi": "Anh tốt bụng quá",
        "tag": "칭찬"
      },
      {
        "ko": "저는 한국에서 왔어요",
        "vi": "Tôi đến từ Hàn Quốc",
        "tag": "소개"
      },
      {
        "ko": "고향이 어디예요?",
        "vi": "Quê anh ở đâu vậy?",
        "tag": "고향"
      }
    ]
  }
];
var GENERIC_CHIPS = [
  {
    "ko": "네, 알겠어요",
    "vi": "Vâng, tôi hiểu rồi",
    "tag": "대답"
  },
  {
    "ko": "잠시만요",
    "vi": "Chờ tôi một chút nha",
    "tag": "대답"
  },
  {
    "ko": "천천히 다시 말해 주세요",
    "vi": "Nói chậm lại giúp tôi nha",
    "tag": "대답"
  },
  {
    "ko": "화면에 적어 주세요",
    "vi": "Ghi ra màn hình giúp tôi nha",
    "tag": "대답"
  },
  {
    "ko": "이거 사진으로 보여 드릴게요",
    "vi": "Tôi cho anh xem hình nha",
    "tag": "대답"
  },
  {
    "ko": "괜찮아요, 고맙습니다",
    "vi": "Không sao đâu, cảm ơn nha",
    "tag": "대답"
  },
  {
    "ko": "다시 한 번 확인해 주세요",
    "vi": "Kiểm tra lại giúp tôi nha",
    "tag": "대답"
  },
  {
    "ko": "죄송해요, 잘 못 들었어요",
    "vi": "Xin lỗi, tôi nghe không rõ",
    "tag": "대답"
  }
];
function normSuggest(s) {
  var x = stripTones(s || "");
  x = x.replace(/[âă]/g, "a").replace(/ê/g, "e").replace(/ô/g, "o").replace(/ơ/g, "o").replace(/ư/g, "u").replace(/đ/g, "d");
  x = x.replace(/[^0-9a-z가-힣]+/g, " ");
  return x.replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
}
function suggestionKeyHit(hay, key) {
  var k = String(key || "");
  var exact = false;
  if (k.charAt(0) === "=") { exact = true; k = k.slice(1); }
  if (!k) return false;
  if (/[가-힣]/.test(k)) return hay.indexOf(k) >= 0;
  var kn = normSuggest(k);
  if (!kn) return false;
  return exact ? (hay.indexOf(" " + kn + " ") >= 0) : (hay.indexOf(" " + kn) >= 0);
}
function buildSuggestions(sourceText, translation) {
  var hay = " " + normSuggest((sourceText || "") + " " + (translation || "")) + " ";
  var scored = [];
  for (var i = 0; i < SUGGESTION_RULES.length; i++) {
    var rule = SUGGESTION_RULES[i];
    var score = 0;
    for (var j = 0; j < rule.keys.length; j++) {
      if (suggestionKeyHit(hay, rule.keys[j])) score++;
    }
    if (score > 0) scored.push({ rule: rule, score: score, order: i });
  }
  scored.sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); });
  // 화면에 표시할 추천답변은 4개(2열×2줄)까지 — 다중 카테고리: 1순위 2개+2순위 2개,
  // 단일 카테고리: 1순위 3개+일반 1개, 매칭 없음: 일반 4개.
  var MAX_SUGGESTIONS = 4;
  var picked = [];
  var seen = {};
  function takeFrom(rule, limit) {
    var added = 0;
    for (var c = 0; c < rule.chips.length && added < limit && picked.length < MAX_SUGGESTIONS; c++) {
      var chip = rule.chips[c];
      if (!seen[chip.ko]) { picked.push(chip); seen[chip.ko] = true; added++; }
    }
  }
  if (scored.length === 1) {
    takeFrom(scored[0].rule, 3);
  } else {
    for (var s = 0; s < scored.length && picked.length < MAX_SUGGESTIONS; s++) takeFrom(scored[s].rule, 2);
  }
  for (var g = 0; g < GENERIC_CHIPS.length && picked.length < MAX_SUGGESTIONS; g++) {
    var gc = GENERIC_CHIPS[g];
    if (!seen[gc.ko]) { picked.push(gc); seen[gc.ko] = true; }
  }
  return picked.slice(0, MAX_SUGGESTIONS);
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
      note: String(it.note == null ? '' : it.note),
      koAlt: String(it.koAlt == null ? '' : it.koAlt).replace(/^\s+|\s+$/g, ''),
      viAlt: String(it.viAlt == null ? '' : it.viAlt).replace(/^\s+|\s+$/g, '')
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
  var nl = n.replace(/ /g, '');
  var sorted = glossary.slice().sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
  for (var i = 0; i < sorted.length; i++) {
    var g = sorted[i];
    if (!allowsDir(g, src)) continue;
    var a = (src === 'ko') ? g.ko : g.vi;
    var b = (src === 'ko') ? g.vi : g.ko;
    if (!a || !b) continue;
    if (normMatch(a) === n) return { entry: g, translation: b };
    // 지역명 한글 변형(락쟈·락 자 등)·성조 없는 표기 변형도 완전 일치로 본다
    var alts = altTokens((src === 'ko') ? g.koAlt : g.viAlt);
    for (var k = 0; k < alts.length; k++) {
      var an = normMatch(alts[k]);
      if (!an) continue;
      if (an === n || an.replace(/ /g, '') === nl) return { entry: g, translation: b };
    }
  }
  return null;
}

/* ── 베트남 지역명 보호/치환 ──────────────────────────────────────────
   한국어→베트남어: 한글 지명 변형(락쟈·푸꾸엉 등)을 번역 전에 정확한 베트남어
   지명(성조 포함, Rạch Giá·Phú Cường)으로 바꿔 넣어 번역문 자체가 올바른 지명을
   쓰게 한다. 베트남어→한국어: 베트남어 지명(Rạch Giá·Rach Gia 등)을 번역 전
   자리표시자(__PLACE0__)로 지켜 두었다가 번역 뒤 자연스러운 한글 지명(락자)으로
   되돌린다. */
var PLACE_CAT = '지역명';
var PLACE_KO_PRE_SKIP = { '후에': true, '훼': true, '빈 통': true };

export function altTokens(v) {
  if (Array.isArray(v)) v = v.join(',');
  return String(v == null ? '' : v).split(',').map(function (x) { return x.replace(/^\s+|\s+$/g, ''); })
    .filter(function (x) { return !!x; });
}

function isPlaceEntry(g) { return !!g && g.cat === PLACE_CAT; }
function koMainOf(g) { return String(g.ko || '').split('(')[0].replace(/^\s+|\s+$/g, ''); }
// 베트남어 성조·고유 모음을 ASCII로 접는다(길이 1:1 유지) — Rạch Giá = Rach Gia = rach gia
function asciiFold(s) {
  var x = stripTones(s || '');
  var out = '';
  for (var i = 0; i < x.length; i++) {
    var ch = x.charAt(i);
    if (ch === 'ư') out += 'u';
    else if (ch === 'ơ') out += 'o';
    else if (ch === 'ă' || ch === 'â') out += 'a';
    else if (ch === 'ê') out += 'e';
    else if (ch === 'ô') out += 'o';
    else if (ch === 'đ') out += 'd';
    else out += ch;
  }
  return out.toLowerCase();
}
function viFoldTokens(s) { return asciiFold(s).replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, ''); }
function hasRawViPhrase(text, phrase) {
  if (!phrase) return false;
  var re = new RegExp('(^|[^A-Za-z\\u00C0-\\u1EF9])' + escapeRe(phrase) + '(?=[^A-Za-z\\u00C0-\\u1EF9]|$)', 'i');
  return re.test(String(text || ''));
}

function buildKoPlaceCands(glossary) {
  var out = [];
  for (var i = 0; i < glossary.length; i++) {
    var g = glossary[i];
    if (!isPlaceEntry(g) || !allowsDir(g, 'ko') || !g.vi) continue;
    var vs = [koMainOf(g)].concat(altTokens(g.koAlt));
    for (var v = 0; v < vs.length; v++) {
      var variant = vs[v];
      if (!variant || variant.length < 2 || PLACE_KO_PRE_SKIP[variant]) continue;
      out.push({ variant: variant, to: g.vi, entry: g });
    }
  }
  out.sort(function (a, b) { return b.variant.length - a.variant.length; });
  return out;
}

function buildViPlaceCands(glossary) {
  var out = [];
  for (var i = 0; i < glossary.length; i++) {
    var g = glossary[i];
    if (!isPlaceEntry(g) || !allowsDir(g, 'vi') || !g.ko) continue;
    var to = koMainOf(g) || g.ko;
    var vs = [String(g.vi || '').replace(/^\s+|\s+$/g, '')].concat(altTokens(g.viAlt));
    for (var v = 0; v < vs.length; v++) {
      var raw = vs[v];
      if (!raw) continue;
      var nv = asciiFold(raw).replace(/^\s+|\s+$/g, '');
      if (nv.length < 2) continue;
      out.push({ nv: nv, to: to, raw: raw, entry: g });
    }
  }
  out.sort(function (a, b) { return b.nv.length - a.nv.length; });
  return out;
}

// 성조를 뗀 문자열에서 지명 후보를 찾는다(길이 1:1 유지). 단어 경계만 보고 겹침은 긴 쪽 우선.
function findViPlaceMatches(text, cands) {
  // asciiFold는 길이를 그대로 두므로 인덱스가 원문과 1:1로 대응한다
  var nt = asciiFold(text);
  var taken = {};
  var matches = [];
  for (var c = 0; c < cands.length; c++) {
    var cd = cands[c];
    var nv = cd.nv;
    var from = 0;
    while (from <= nt.length - nv.length) {
      var idx = nt.indexOf(nv, from);
      if (idx < 0) break;
      var end = idx + nv.length;
      var before = idx > 0 ? nt.charAt(idx - 1) : '';
      var after = end < nt.length ? nt.charAt(end) : '';
      var okB = !before || !/[a-z0-9]/.test(before) && before !== '_';
      var okA = !after || !/[a-z0-9]/.test(after) && after !== '_';
      var overlap = false;
      for (var k = idx; k < end; k++) { if (taken[k]) { overlap = true; break; } }
      if (okB && okA && !overlap) {
        for (var k2 = idx; k2 < end; k2++) taken[k2] = true;
        matches.push({ start: idx, end: end, to: cd.to, raw: text.slice(idx, end), entry: cd.entry });
      }
      from = idx + 1;
    }
  }
  matches.sort(function (a, b) { return a.start - b.start; });
  return matches;
}

// 번역 전 지명 보호/치환. ko→vi는 표준 베트남어 지명으로 바로 치환(자리표시자 없음),
// vi→ko는 자리표시자 토큰으로 지켜 두었다가 번역 뒤 placeNameRestore로 되돌린다.
export function placeNamePrep(text, src, dst, glossary) {
  var res = { text: String(text == null ? '' : text), tokens: [], used: [], corrections: [] };
  if (!res.text || !glossary || !glossary.length) return res;
  if (src === 'ko' && dst === 'vi') {
    var cands = buildKoPlaceCands(glossary);
    var out = res.text;
    for (var i = 0; i < cands.length; i++) {
    var c = cands[i];
    if (out.indexOf(c.variant) >= 0) {
      out = out.split(c.variant).join(c.to);
      res.corrections.push({ from: c.variant, to: c.to, id: c.entry.id });
      res.used.push({ term: c.variant, prefer: c.to, id: c.entry.id });
    }
  }
  res.text = out;
  } else if (src === 'vi' && dst === 'ko') {
    var cands2 = buildViPlaceCands(glossary);
    var ms = findViPlaceMatches(res.text, cands2);
    if (ms.length) {
      var out2 = '';
      var pos = 0;
      for (var m = 0; m < ms.length; m++) {
        var mt = ms[m];
        out2 += res.text.slice(pos, mt.start);
        var tok = '__PLACE' + m + '__';
        out2 += tok;
        res.tokens.push({ token: tok, to: mt.to, from: mt.raw, id: mt.entry.id });
        res.corrections.push({ from: mt.raw, to: mt.to, id: mt.entry.id });
        res.used.push({ term: mt.raw, prefer: mt.to, id: mt.entry.id });
        pos = mt.end;
      }
      out2 += res.text.slice(pos);
      res.text = out2;
    }
  }
  return res;
}

export function placeNameRestore(text, tokens) {
  var out = String(text == null ? '' : text);
  if (!tokens || !tokens.length) return out;
  for (var i = 0; i < tokens.length; i++) {
    var t = tokens[i];
    if (!t || !t.token) continue;
    out = out.split(t.token).join(t.to);
    out = out.split(t.token.toLowerCase()).join(t.to);
    out = out.split(t.token.toUpperCase()).join(t.to);
  }
  return out;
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
      var hitKo = null;
      if (!(isPlaceEntry(g) && PLACE_KO_PRE_SKIP[term]) && koHay.indexOf(term.toLowerCase()) >= 0) hitKo = term;
      else {
        var kalts = altTokens(g.koAlt);
        for (var ka = 0; ka < kalts.length; ka++) {
          if (kalts[ka].length >= 2 && koHay.indexOf(kalts[ka].toLowerCase()) >= 0) { hitKo = kalts[ka]; break; }
        }
      }
      if (hitKo) {
        out.push({ term: hitKo, prefer: g.vi || '', note: g.note || '', id: g.id });
      }
    } else {
      var hitVi = '';
      var rawHayV = String(text || '');
      var hayF = ' ' + viFoldTokens(text) + ' ';
      var vcands = [String(g.vi || '')].concat(altTokens(g.viAlt));
      var foldMin = isPlaceEntry(g) ? 3 : 5;
      for (var vc = 0; vc < vcands.length; vc++) {
        var candV = vcands[vc];
        if (!candV) continue;
        if (hasRawViPhrase(rawHayV, candV)) { hitVi = candV; break; }
        var vcf = viFoldTokens(candV);
        if (vcf.length >= foldMin && hayF.indexOf(' ' + vcf + ' ') >= 0) { hitVi = candV; break; }
      }
      if (hitVi) {
        out.push({ term: hitVi, prefer: g.ko || '', note: g.note || '', id: g.id });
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
  // 지역명 변형은 오프라인에서도 먼저 표준 지명으로 바꿔 둔다(락쟈→Rạch Giá, Rạch Giá→락자)
  var prep = placeNamePrep(text, src, dst, glossary);
  var out = prep.text;
  var used = prep.used.slice();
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
  out = placeNameRestore(out, prep.tokens);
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
  suggestionKeyHit,
  normSuggest,
  SUGGESTION_RULES,
  GENERIC_CHIPS,
  escapeRe
};
