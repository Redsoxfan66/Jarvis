const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze, describe } = require('../../src/openjarvis/server/hud/insights.js');
const report = (values) => ({
  total_reported_views: values.reduce((a, b) => a + b, 0),
  rows: values.map((views, i) => ({
    views,
    date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
  })),
});
test('charts and spoken guide share the same dates, peak and equal comparison windows', () => {
  const data = report([25, 5, 5, 5, 15, 10, 5]);
  data.rows.reverse();
  const r = analyze(data, 7);
  assert.equal(r.average, 10);
  assert.deepEqual(r.peak, { date: '2026-01-01', views: 25, tied_days: 1 });
  assert.equal(r.latest.views, 5);
  assert.equal(r.trend.percent, 100);
  assert.equal(r.trend.prior.views, 15);
  assert.equal(r.trend.recent.views, 30);
  assert.match(
    describe(data, 'instagram', 7, (d) => d),
    /70 views.*2026-01-01.*25.*30 views versus 15/,
  );
});
test('unreported dates and duplicate rows do not cause made-up changes', () => {
  const data = report([4, 3, 0, 2, 1, 8]);
  data.rows.push({ date: '2026-01-01', views: 5 });
  data.total_reported_views += 5;
  const r = analyze(data, 7);
  assert.equal(r.reported_days, 6);
  assert.equal(r.peak.views, 9);
  assert.equal(r.trend, null);
  assert.match(
    describe(data, 'youtube', 7, (d) => d),
    /6 of 7 days/,
  );
});
test('no division by zero and no fabricated stats on provider errors', () => {
  const r = analyze(report([1, 0, 0, 0, 1, 2, 3]), 7);
  assert.equal(r.trend.percent, null);
  assert.equal(r.trend.change, 6);
  assert.equal(analyze({ error: 'quota' }, 7).peak, null);
  assert.equal(
    describe({ error: 'quota' }, 'youtube', 7, (d) => d),
    'quota',
  );
  assert.equal(analyze(report([0]), 1).average, 0);
  assert.equal(analyze({ ...report([3, 4]), truncated: true }, 7).average, null);
});
test('trends require contiguous dates. Monthly and quarterly views have longer windows', () => {
  const data = report(Array(30).fill(10));
  assert.equal(analyze(data, 30).trend.days_each, 7);
  data.rows[29].date = '2026-02-01';
  assert.equal(analyze(data, 30).trend, null);
  const all = analyze(report(Array(90).fill(1)), 90);
  assert.equal(all.trend.days_each, 30);
  assert.equal(all.peak.tied_days, 90);
});
