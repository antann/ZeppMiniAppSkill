// Counts something every day. No @zos imports: storage and clock are passed in,
// so the rules can be tested in Node.
const KEY = 'days'
const SHOWN = 7
const KEPT = 14 // more than shown: a wrong clock must not push out good days
const DAY_MS = 24 * 60 * 60 * 1000

/** 'YYYY-MM-DD'; months are 1-12, as in the Time sensor. */
export function dayKey(year, month, date) {
  return `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`
}

// Whole days, without the time zone of the watch.
function dayNumber(day) {
  const [year, month, date] = day.split('-').map(Number)
  return Date.UTC(year, month - 1, date) / DAY_MS
}

/** 1-7, Monday is 1, as in the Time sensor. */
export function weekday(day) {
  // Day 0, 1970-01-01, was a Thursday.
  return ((dayNumber(day) + 3) % 7) + 1
}

function isEntry(entry) {
  return !!entry && /^\d{4}-\d\d-\d\d$/.test(entry.day) && Number.isInteger(entry.count) && entry.count > 0
}

export function createCounter(storage, today) {
  // Read every time: two pages never show different numbers. Data that cannot
  // be read means an empty history, never an app that no longer opens.
  function load() {
    try {
      return JSON.parse(storage.getItem(KEY)).filter(isEntry)
    } catch (e) {
      return []
    }
  }

  const countOf = (entries, day) => {
    const entry = entries.find((e) => e.day === day)
    return entry ? entry.count : 0
  }

  return {
    count: () => countOf(load(), today()),

    add() {
      const day = today()
      const entries = load()
      const count = countOf(entries, day) + 1
      if (count > 1) entries.find((e) => e.day === day).count = count
      else entries.unshift({ day, count })
      // The newest entries are kept, not the newest dates: if the clock goes
      // back, the days already counted stay.
      storage.setItem(KEY, JSON.stringify(entries.slice(0, KEPT)))
      return count
    },

    // Only the last 7 days, or a weekday name would not tell which week it is.
    history() {
      const now = dayNumber(today())
      const age = (entry) => now - dayNumber(entry.day)
      return load()
        .filter((entry) => age(entry) >= 0 && age(entry) < SHOWN)
        .sort((a, b) => age(a) - age(b))
    },
  }
}
