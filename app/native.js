// iPhone-only features. Bundled into www/index.html by app/ios.mjs; everywhere else window.NAT is undefined.
import { SystemBars } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';

const KEY = 'crab-times', quiet = p => p.catch(e => console.log('native:', e && e.message));
// iOS can clear web storage when space is low, so setup, pins and trips are also kept in Preferences.
const restored = (async () => {
  if (localStorage.getItem(KEY)) return;
  const { value } = await Preferences.get({ key: KEY });
  if (value) { localStorage.setItem(KEY, value); location.reload(); }
})().catch(() => {});

// Trip times are Pacific wall-clock minutes. Turn one into a real moment, wherever the phone is.
export function pacific(min) {
  const want = min * 6e4, seen = ms => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map(x => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
  let ms = want + 8 * 36e5; ms += want - seen(ms); return new Date(ms);
}
export function reminders(trips, now = Date.now()) {
  return trips.flatMap(({ key, name, start, label }) => {
    const n = Math.abs([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 1e9, go = pacific(start).getTime();
    return [
      { id: n * 2, title: `Crabbing tomorrow, ${label}`, body: `${name}. Check the surf forecast and state closures before you go.`, at: go - 864e5 },
      { id: n * 2 + 1, title: `${name} at ${label}`, body: 'Your window starts in 3 hours. Check conditions, and bring your crab gauge.', at: go - 3 * 36e5 },
    ].filter(x => x.at > now).map(({ at, ...x }) => ({ ...x, schedule: { at: new Date(at) }, extra: { trip: key } }));
  });
}
let queue = Promise.resolve(), bar = '';
window.NAT = {
  restored,
  // Asks for permission the first time. The answer stays on the phone.
  locate: async () => { const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 6e5 }); return { la: coords.latitude, lo: coords.longitude }; },
  save: json => quiet(Preferences.set({ key: KEY, value: json })),
  ready: () => quiet(SplashScreen.hide()),
  bar: light => { const style = light ? 'LIGHT' : 'DARK'; if (style != bar) { bar = style; quiet(SystemBars.setStyle({ style })); } },
  // Returns whether reminders are on. Asks for permission only when the person saves a trip.
  trips: (list, ask) => (queue = queue.then(async () => {
    let { display } = await LocalNotifications.checkPermissions();
    if (display.startsWith('prompt') && ask) ({ display } = await LocalNotifications.requestPermissions());
    if (display != 'granted') return false;
    const { notifications: old } = await LocalNotifications.getPending();
    if (old.length) await LocalNotifications.cancel({ notifications: old.map(({ id }) => ({ id })) });
    const notifications = reminders(list);
    if (notifications.length) await LocalNotifications.schedule({ notifications });
    return true;
  }).catch(() => false)),
  onTrip: f => quiet(LocalNotifications.addListener('localNotificationActionPerformed', e => f(e.notification.extra?.trip))),
};
