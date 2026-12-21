// Exam countdown, Sunday 17 Jan 2027. Masar look: ivory ground, navy ink, brass accent, serif numerals. Right to left.
const M = Modifier, P = ColorProvider, { Normal, SemiBold } = FontWeight, middle = Alignment.CenterVertically;
const K = { ground: P("#F9F7F1", "#1E1C19"), ink: P("#1B2A4A", "#E9E1D6"), soft: P("#5E6470", "#B9B0A3"), box: P("#F3EEE2", "#2A2723"), brass: P("#A6732B", "#E0BA73"), brassInk: P("#8A5B1E", "#E0BA73"), track: P("#D9CFB8", "#4A453C") };

// DATES, from start.js as they are.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const midnights = (now, n = 30) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));

// THE EXAM, in Gregorian days. The path starts on the day the countdown began.
const START = dayAt(2026, 12, 21), EXAM = dayAt(2027, 1, 17), N = EXAM - START + 1;
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const sayDate = (day, long) => { const p = partsOf(day); return (long ? WEEKDAYS[p.weekday] + "، " : "") + p.n + " " + MONTHS[p.month - 1]; };
const daysWord = n => (n <= 10 ? "أيام" : "يومًا");
// [number or null, noun] for the hero, and the line under it.
const countOf = left => {
  const weeks = Math.floor(left / 7), rest = left % 7;
  if (left < 0) return { big: [null, "انتهى"], sub: null };
  if (left === 0) return { big: [null, "اليوم"], sub: null };
  if (left === 1) return { big: [null, "غدًا"], sub: null };
  if (left < 7) return { big: left === 2 ? [null, "يومان"] : [String(left), "أيام"], sub: null };
  return { big: weeks === 2 ? [null, "أسبوعان"] : [String(weeks), weeks === 1 ? "أسبوع" : weeks <= 10 ? "أسابيع" : "أسبوعًا"], sub: rest === 0 ? null : rest === 1 ? "و 1 يوم" : rest === 2 ? "و يومان" : "و " + rest + " أيام" };
};

// THE PATH: one node for each day, from the right (the start) to the left (the exam) in a wide cell, from the top down in a tall one.
const PAD = 7;
const spot = (t, w, h, vert) => {
  const a = Math.sin(t * Math.PI * 3);
  if (vert) return [w / 2 + (w / 2 - PAD) * a, PAD + t * (h - 2 * PAD)];
  return [w - PAD - t * (w - 2 * PAD), h / 2 - (h / 2 - PAD) * a];
};
const track = (w, h, vert, el, says) => {
  const r = Math.max(1.3, Math.min(3.4, ((vert ? h : w) - 2 * PAD) / (N - 1) * 0.3));
  return Canvas(M.size(w, h).semantics({ contentDescription: says }), d => {
    const trace = to => { const k = Math.max(2, Math.round(to * 90)); let s = ""; for (let i = 0; i <= k; i++) { const [x, y] = spot(to * i / k, w, h, vert); s += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); } return Path(s); };
    d.drawPath({ path: trace(1), color: K.track, style: Stroke({ width: 1.5, cap: StrokeCap.Round }) });
    if (el > 0) d.drawPath({ path: trace(el / (N - 1)), color: K.brass, style: Stroke({ width: 2, cap: StrokeCap.Round }) });
    for (let i = 0; i < N; i++) {
      const [x, y] = spot(i / (N - 1), w, h, vert), center = Offset(x, y), week = i < N - 1 && (N - 1 - i) % 7 === 0, done = i < el;
      if (i === N - 1) {
        d.drawCircle({ color: K.ink, radius: r * 2.4, center });
        d.drawCircle({ color: K.brass, radius: r * 3.4, center, style: Stroke({ width: 1.5 }) });
      } else if (i === el) {
        d.drawCircle({ color: K.ground, radius: r * 3, center });
        d.drawCircle({ color: K.brass, radius: r * 3, center, style: Stroke({ width: 2 }) });
        d.drawCircle({ color: K.brass, radius: r * 1.6, center });
      } else {
        d.drawCircle({ color: done ? K.brass : K.track, radius: week ? r * 1.6 : r, center });
        if (week) d.drawCircle({ color: done ? K.brass : K.soft, radius: r * 2.4, center, style: Stroke({ width: 1 }) });
      }
    }
  });
};

widget = {
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the count goes down at midnight
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), s = Math.min(ctx.fontScale, 1.3), hh = x => Math.round(x * s);
    const today = dayOf(ctx.now, ctx.timeZone), left = EXAM - today, el = Math.max(0, Math.min(N - 1, today - START));
    const { big, sub } = countOf(left), short = sayDate(EXAM, false), full = sayDate(EXAM, true), total = left > 0 ? left + " " + daysWord(left) : null;
    const says = left > 0 ? "مسار الأيام، بقي " + left + " " + daysWord(left) + " حتى الاختبار يوم " + full : "موعد الاختبار " + full;
    const hero = size => say(big[0] === null ? big[1] : big[0] + " " + big[1], size, FontWeight.Bold, K.ink, M.fillMaxWidth(), { fontFamily: FontFamily.Serif, autoSize: TextAutoSize.StepBased({ minFontSize: 20, maxFontSize: size }) });
    const subLine = say(sub ?? short, 17, SemiBold, K.brassInk, M.fillMaxWidth());
    const label = (text, icon) => Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon("calendar", M.size(20), { tint: K.brassInk }) : null, say(text, icon ? 15 : 13, Normal, K.soft));
    const lab = H >= 190 || f !== "small";
    const head = (text, icon, size, m = M) => Column(m, { verticalArrangement: Arrangement.spacedBy(2) }, lab ? label(text, icon) : null, hero(size), subLine);
    const root = (m, ...kids) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Rtl), Surface({ color: K.ground, contentColor: K.ink }, Column(m, ...kids)));
    const meta = Column({ horizontalAlignment: Alignment.End, verticalArrangement: Arrangement.spacedBy(4) }, say(full, 15, Normal, K.soft), total ? say("المتبقي " + total, 15, SemiBold, K.ink) : null);
    const roomy = W >= 330;

    if (f === "small") {
      const ph = Math.max(24, H - 2 * E - hh(lab ? 118 : 96));
      return root(M.fillMaxSize().padding(E), head("الاختبار", false, 34), Spacer(M.height(6)), Box(M.weight(1).fillMaxWidth(), { contentAlignment: Alignment.Center }, track(W - 2 * E, ph, false, el, says)));
    }
    if (f === "wide") {
      if (H < 190) {   // on its side: the hero and the path in one row
        const lw = Math.round((W - 2 * E) * 0.5);
        return root(M.fillMaxSize().padding(E), Row(M.fillMaxSize(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(10) },
          Column(M.width(lw), hero(28), say(sub ?? "حتى الاختبار", 15, SemiBold, K.brassInk)),
          Box(M.weight(1).fillMaxHeight(), { contentAlignment: Alignment.Center }, track(W - 2 * E - lw - 10, Math.max(30, H - 2 * E), false, el, says))));
      }
      const ph = Math.max(30, H - 2 * E - hh(124) - 12);
      return root(M.fillMaxSize().padding(E), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Top }, head(roomy ? "الاختبار" : "الاختبار، " + short, true, 34, M.weight(1)), roomy ? meta : null),
        Spacer(M.height(12)), Box(M.weight(1).fillMaxWidth(), { contentAlignment: Alignment.Center }, track(W - 2 * E, ph, false, el, says)));
    }
    if (f === "tall") {
      const ph = Math.max(60, H - 2 * E - hh(112) - hh(30) - 24);
      return root(M.fillMaxSize().padding(E), head("الاختبار", false, 34), Spacer(M.height(12)),
        Box(M.weight(1).fillMaxWidth(), { contentAlignment: Alignment.Center }, track(W - 2 * E, ph, true, el, says)), Spacer(M.height(12)),
        say(short, 15, SemiBold, K.ink, M.fillMaxWidth()));
    }
    // large: the head, the path, then the Sundays that are left
    const hs = H >= 480 ? 48 : 34, headH = hh(hs === 48 ? 120 : 106), ph = Math.max(56, Math.min(150, Math.round((H - 2 * E - headH) * 0.3)));
    const miles = [4, 3, 2, 1, 0].map(k => EXAM - 7 * k).filter(d => d >= today);
    const k = Math.min(miles.length, fits(H - 2 * E - headH - ph - 24 - 12, 34, ctx));
    const due = d => d === today ? "اليوم" : d === today + 1 ? "غدًا" : d === today + 2 ? "بعد يومين" : "بعد " + (d - today) + " " + daysWord(d - today);
    const row = d => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(10) },
      d === EXAM ? Icon("flag", M.size(20), { tint: K.brassInk }) : Box(M.size(8).background(K.brass, CircleShape)),
      say(sayDate(d, false), 15, d === EXAM ? SemiBold : Normal, K.ink, M.weight(1)), say(due(d), 15, SemiBold, K.brassInk));
    return root(M.fillMaxSize().padding(E), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Top }, head("الاختبار", true, hs, M.weight(1)), roomy ? meta : null),
      Spacer(M.height(12)), Box(M.fillMaxWidth(), { contentAlignment: Alignment.Center }, track(W - 2 * E, ph, false, el, says)), Spacer(M.height(12)),
      Column(M.weight(1).fillMaxWidth().background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 6 }), LazyColumn(M.fillMaxSize(), items(miles, { key: d => d }, row))));
  },
};
