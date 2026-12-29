// Pure calculations shared by the visible chart, typed commands and spoken report.
const JarvisInsights = (() => {
  const periods = { last_1dT: 1, last_7d: 7, last_30d: 30, last_90d: 90 };
  function analyze(report, days) {
    const byDay = new Map();
    let incomplete = false;
    for (const row of report?.rows || []) {
      const d = String(row.date || '').slice(0, 10);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        !Number.isFinite(Date.parse(d)) ||
        new Date(d).toISOString().slice(0, 10) !== d ||
        !Number.isFinite(row.views) ||
        row.views < 0
      ) {
        incomplete = true;
        continue;
      }
      byDay.set(d, (byDay.get(d) || 0) + row.views);
    }
    const points = [...byDay].sort(([a], [b]) => a.localeCompare(b));
    const n = points.length;
    const result = {
      points,
      reported_days: n,
      requested_days: days,
      trend: null,
      peak: null,
      latest: null,
      average: null,
    };
    if (!n || incomplete || report.truncated) return result;
    const total = points.reduce((s, p) => s + p[1], 0);
    if (!Number.isFinite(report.total_reported_views) || total !== report.total_reported_views)
      return result;
    const peak = points.reduce((a, b) => (b[1] > a[1] ? b : a));
    result.peak = {
      date: peak[0],
      views: peak[1],
      tied_days: points.filter((p) => p[1] === peak[1]).length,
    };
    result.average = +(total / n).toFixed(1);
    result.latest = { date: points.at(-1)[0], views: points.at(-1)[1] };
    // Two equal windows within the requested span, only with complete coverage.
    if (
      n !== days ||
      n < 6 ||
      Date.parse(points.at(-1)[0]) - Date.parse(points[0][0]) !== (days - 1) * 86400000
    )
      return result;
    const width = days === 7 ? 3 : days === 30 ? 7 : 30;
    const windowStats = (rows) => ({
      start: rows[0][0],
      end: rows.at(-1)[0],
      views: rows.reduce((sum, p) => sum + p[1], 0),
    });
    const prior = windowStats(points.slice(-2 * width, -width));
    const recent = windowStats(points.slice(-width));
    const change = recent.views - prior.views;
    result.trend = {
      days_each: width,
      prior,
      recent,
      change,
      percent: prior.views ? +((100 * change) / prior.views).toFixed(1) : null,
    };
    return result;
  }
  function describe(data, platform, days, formatDay) {
    if (!data) return 'Loading views…';
    if (data.error) return data.error;
    const info = analyze(data, days);
    const num = (n) => n.toLocaleString('en-US');
    const title = platform === 'instagram' ? 'Instagram' : 'YouTube';
    const range = days === 1 ? 'today' : 'over the last ' + days + ' days';
    if (!Number.isFinite(data.total_reported_views))
      return title + ' did not return a reliable total ' + range + '.';
    let summary = title + ' reported ' + num(data.total_reported_views) + ' views ' + range + '.';
    if (info.reported_days !== days)
      summary += ' ' + info.reported_days + ' of ' + days + ' days had dated views.';
    if (info.peak && info.reported_days > 1) {
      summary +=
        ' ' +
        formatDay(info.peak.date) +
        (info.peak.tied_days > 1 ? ' tied for the most' : ' had the most') +
        ' with ' +
        num(info.peak.views) +
        '.';
    }
    if (info.trend) {
      const t = info.trend;
      summary +=
        ' The latest ' +
        t.days_each +
        ' days had ' +
        num(t.recent.views) +
        ' views versus ' +
        num(t.prior.views) +
        ' in the preceding ' +
        t.days_each +
        '.';
    }
    return summary;
  }
  return { periods, analyze, describe };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = JarvisInsights;
