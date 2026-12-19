const NodeHelper = require("node_helper");
const select = require("./quakes");

async function read(period) {
  const response = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_" + period + ".geojson",
    {signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw Error("USGS HTTP " + response.status);
  return response.json();
}

// Reuse the larger monthly download across refreshes and mirror instances.
let history;
let expires = 0;
function month() {
  if (!history || Date.now() >= expires) {
    expires = Date.now()+900000;
    history = read("month").catch(err => { history = null; throw err; });
  }
  return history;
}
module.exports = NodeHelper.create({
  async socketNotificationReceived(name, data) {
    if (name !== "EQ_GET") return;
    const {id,minMagnitude,maxEntries} = data;
    try {
      const feed = await read("day");
      const fetched = Date.now();
      const result = select.summary(feed,data,fetched);
      if (result.rows.length < maxEntries) {
        try {
          const ids = new Set(result.rows.map(q=>q.id));
          const older = select(await month(),minMagnitude,Infinity,data)
            .filter(q=>!ids.has(q.id) && q.time<=fetched-86400000 && q.time>fetched-30*86400000);
          result.rows = result.rows.concat(older).slice(0,maxEntries);
        } catch (err) {
          result.partial = true;
          console.warn("MMM-Earthquake history:",err.message);
        }
      }
      this.sendSocketNotification("EQ_RESULT",{id,...result,fetched});
    } catch (err) {
      console.warn("MMM-Earthquake:",err.message);
      this.sendSocketNotification("EQ_RESULT",{id,error:true});
    }
  }
});
