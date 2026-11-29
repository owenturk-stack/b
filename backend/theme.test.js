const test = require('node:test');
const assert = require('node:assert/strict');
const { activeTheme, validateSchedule } = require('./theme');

test('scheduled dates are inclusive and use Brussels time, then return to the manual theme', () => {
  const settings = {
    manualTheme: 'spring',
    schedules: [{ theme: 'christmas', startDate: '2026-12-24', endDate: '2026-12-25' }]
  };
  assert.equal(activeTheme(settings, new Date('2026-12-23T22:59:59Z')), 'spring');
  assert.equal(activeTheme(settings, new Date('2026-12-23T23:00:00Z')), 'christmas');
  assert.equal(activeTheme(settings, new Date('2026-12-25T22:59:59Z')), 'christmas');
  assert.equal(activeTheme(settings, new Date('2026-12-25T23:00:00Z')), 'spring');
});

test('Brussels scheduling respects daylight saving time', () => {
  const settings = {
    manualTheme: 'default',
    schedules: [{ theme: 'summer', startDate: '2026-06-01', endDate: '2026-06-01' }]
  };
  assert.equal(activeTheme(settings, new Date('2026-05-31T21:59:59Z')), 'default');
  assert.equal(activeTheme(settings, new Date('2026-05-31T22:00:00Z')), 'summer');
  assert.equal(activeTheme(settings, new Date('2026-06-01T22:00:00Z')), 'default');
});

test('schedules reject invalid themes, dates and inclusive overlaps', () => {
  const schedules = [{ startDate: '2026-12-24', endDate: '2026-12-25' }];
  assert.ok(validateSchedule({ theme: 'default', startDate: '2026-12-01', endDate: '2026-12-02' }, schedules));
  assert.ok(validateSchedule({ theme: 'christmas', startDate: '2026-02-30', endDate: '2026-03-01' }, schedules));
  assert.ok(validateSchedule({ theme: 'christmas', startDate: '2026-12-26', endDate: '2026-12-25' }, schedules));
  assert.ok(validateSchedule({ theme: 'holiday', startDate: '2026-12-25', endDate: '2026-12-26' }, schedules));
  assert.equal(validateSchedule({ theme: 'holiday', startDate: '2026-12-26', endDate: '2026-12-26' }, schedules), null);
});
