const day = 86400000;
function nearby(coords, {latitude,longitude,radiusKm}) {
  if (!radiusKm) return true;
  if (!Number.isFinite(coords?.[0]) || !Number.isFinite(coords[1])) return false;
  const rad = Math.PI / 180;
  const h = Math.sin((coords[1]-latitude)*rad/2)**2 +
    Math.cos(latitude*rad)*Math.cos(coords[1]*rad)*Math.sin((coords[0]-longitude)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h))) <= radiusKm;
}
function select(feed, min, count, region={}) {
  if (!Array.isArray(feed?.features)) throw Error("Invalid USGS response");
  return feed.features.filter(f => f?.properties?.type === "earthquake" &&
    Number.isFinite(f.properties.mag) && f.properties.mag > min &&
    Number.isFinite(f.properties.time) && nearby(f.geometry?.coordinates,region))
    .sort((a,b) => b.properties.time - a.properties.time)
    .slice(0,count)
    .map(({id, properties: {place, mag, time, tsunami}, geometry}) =>
      ({id,place: place || "Unknown location",mag,time,tsunami:tsunami === 1,depth:geometry?.coordinates?.[2]}));
}
function summary(feed, config, now) {
  const all = select(feed,config.minMagnitude,Infinity,config).filter(q=>q.time>now-day && q.time<=now);
  const strongest = all.reduce((best,q)=>Math.max(best,q.mag),-Infinity);
  return {rows:all.slice(0,config.maxEntries), count:all.length, strongest:all.length ? strongest : null,
    alert:all.find(q=>q.mag>=config.significantMagnitude && now-q.time<config.alertDuration)};
}
module.exports = Object.assign(select,{summary});
