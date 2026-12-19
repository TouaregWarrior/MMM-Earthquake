const test = require("node:test");
const assert = require("node:assert/strict");
const select = require("./quakes");
test("Filter by type and strict magnitude before sorting and limiting", () => {
  const event = (time,mag,type="earthquake") => ({properties:{time,mag,type}});
  const features = [event(4,3), event(9,2), event(6,2.01), event(8,5,"quarry blast"), event(1,7),event(10,null)];
  assert.deepEqual(select({features},2,2).map(q=>q.time),[6,4]);
  assert.deepEqual(select({features},8,5),[]);
  assert.throws(()=>select({},2,5));
});

test("Magnitude colour and bold thresholds", () => {
  let view;
  require("node:vm").runInNewContext(require("node:fs").readFileSync("MMM-Earthquake.js","utf8"),
    {Module: {register(name, definition) { view = definition; }}});
  view.config = {...view.defaults};
  const values = [-1,2.9,3,4,5,6,6.9,7,7.9,8,9];
  assert.deepEqual(values.map(v => view.magnitudeStyle(v).color),
    "#B5E8B5 #B5E8B5 #66DD88 #CCDD55 #FFDD44 #FF9933 #FF9933 #FF5533 #FF5533 #FF0000 #FF0000".split(" "));
  for (const v of values) assert.equal(view.magnitudeStyle(v).fontWeight,v >= 7 ? "700" : undefined);
  view.config.magnitudeColours = [{min:4,colour:"gold"},{min:0,colour:"green"}];
  view.config.boldMagnitude = 4;
  assert.equal(view.magnitudeStyle(4).color,"gold");
  view.config.useColour = false;
  assert.equal(view.magnitudeStyle(4).color,undefined);
  assert.equal(view.magnitudeStyle(4).fontWeight,"700");
  view.config.boldMagnitude = false;
  assert.equal(view.magnitudeStyle(8).fontWeight,undefined);
});

test("Daily statistics and significant events include matches outside the list", () => {
  const now=100000000;
  const event=(age,mag,lon=0)=>({properties:{type:"earthquake",time:now-age,mag},geometry:{coordinates:[lon,0,5]}});
  const feed={features:[event(1,3),event(2,7),event(86400000,9),event(3,8,45),event(1,2)]};
  const cfg={minMagnitude:2,maxEntries:1,radiusKm:100,longitude:0,latitude:0,significantMagnitude:7,alertDuration:100};
  const result=select.summary(feed,cfg,now);
  assert.equal(result.count,2);
  assert.equal(result.rows[0].mag,3);
  assert.equal(result.strongest,7);
  assert.equal(result.alert.mag,7);
  assert.equal(select.summary(feed,cfg,now+100).alert,undefined);
  assert.equal(select.summary(feed,{...cfg,latitude:80},now).count,0);
  assert.equal(select.summary(feed,{...cfg,radiusKm:0},now).count,3);
});
