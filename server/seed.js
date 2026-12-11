// Demo places for a first run, so the map is not empty. These are sample
// entries around West Cambridge, not real reports. Delete server/socialcall.db
// to start again from this seed.
import { today } from './db.js';

const daysAgo = (n) => today(new Date(Date.now() - n * 86400000));

export function seed(db) {
  const places = [
    ['Department Library', 'Library', 'West Road', 'Toilets, first floor', 52.2019, 0.1083, 'University Library'],
    ['Sports Centre', 'Gym', 'Philippa Fawcett Drive', 'Changing rooms', 52.2077, 0.0911, 'University Sport'],
    ['Station Café', 'Café', 'Station Road', 'Customer toilet', 52.1957, 0.1310, 'Station Café'],
    ['Lecture Block B', 'Lecture theatre', 'JJ Thomson Avenue', 'Ground floor', 52.2100, 0.0928, 'Estates Division'],
  ];
  const ins = db.prepare('INSERT INTO places (name, kind, address, area, lat, lng, run_by) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const ids = places.map((p) => Number(ins.run(...p).lastInsertRowid));
  const rep = db.prepare('INSERT INTO reports (place_id, item, found, note, day) VALUES (?, ?, ?, ?, ?)');
  const [lib, gym, cafe, lect] = ids;
  rep.run(lib, 'bin', 'missing', 'No bin in any cubicle.', daysAgo(11));
  rep.run(lib, 'bin', 'missing', '', daysAgo(9));
  for (const d of [3, 1, 0]) {
    rep.run(lib, 'pads', 'here', '', daysAgo(d));
    rep.run(lib, 'tampons', 'here', '', daysAgo(d));
  }
  rep.run(lib, 'lock', 'here', '', daysAgo(1));
  rep.run(gym, 'bin', 'missing', 'No sanitary bin in the changing rooms.', daysAgo(9));
  rep.run(gym, 'pads', 'missing', '', daysAgo(9));
  rep.run(cafe, 'pads', 'here', 'Pads at the till, just ask.', daysAgo(4));
  rep.run(cafe, 'tampons', 'here', '', daysAgo(4));
  rep.run(cafe, 'bin', 'here', '', daysAgo(4));
  rep.run(lect, 'pads', 'missing', 'Dispenser empty.', daysAgo(6));
  db.prepare('INSERT INTO replies (place_id, text, fixed_on, day) VALUES (?, ?, ?, ?)').run(lib, 'Bins are ordered for every cubicle.', null, daysAgo(3));
}
