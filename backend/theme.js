const themeIds = ['default', 'holiday', 'christmas', 'halloween', 'summer', 'fall', 'spring'];
const defaultThemeSettings = { manualTheme: 'default', schedules: [] };
const brusselsDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Brussels',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getBrusselsDate(now = new Date()) {
  const parts = brusselsDateFormatter.formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function activeTheme(settings, now = new Date()) {
  const today = getBrusselsDate(now);
  const schedule = settings.schedules.find((entry) => entry.startDate <= today && today <= entry.endDate);
  return schedule ? schedule.theme : settings.manualTheme;
}

function validateSchedule(schedule, schedules) {
  if (!schedule || !themeIds.includes(schedule.theme) || schedule.theme === 'default') {
    return 'Select a seasonal theme.';
  }
  if (!isValidDate(schedule.startDate) || !isValidDate(schedule.endDate) || schedule.startDate > schedule.endDate) {
    return 'Enter valid start and end dates, with the end date on or after the start date.';
  }
  if (schedules.some((entry) => schedule.startDate <= entry.endDate && entry.startDate <= schedule.endDate)) {
    return 'Theme schedules cannot overlap. Remove the existing schedule or choose different dates.';
  }
  return null;
}

module.exports = { themeIds, defaultThemeSettings, activeTheme, validateSchedule };
