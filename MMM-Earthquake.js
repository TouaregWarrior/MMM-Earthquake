Module.register("MMM-Earthquake", {
  defaults: {
    highlightNew: true, highlightDuration: 300000,
    showStatistics: true, showSignificantAlert: true,
    significantMagnitude: 7, alertDuration: 3600000,
    timeMode: "absolute", showTsunamiInfo: true,
    latitude: null, longitude: null, radiusKm: 0,
    maxEntries: 5, minMagnitude: 2, updateInterval: 60000,
    width: "450px", showUpdateTime: true, showDepth: false, useColour: true,
    boldMagnitude: 7,
    magnitudeColours: [
      { min: 0, colour: "#B5E8B5" },
      { min: 3, colour: "#66DD88" },
      { min: 4, colour: "#CCDD55" },
      { min: 5, colour: "#FFDD44" },
      { min: 6, colour: "#FF9933" },
      { min: 7, colour: "#FF5533" },
      { min: 8, colour: "#FF0000" }
    ]
  },
  magnitudeStyle(value) {
    const {useColour, magnitudeColours, boldMagnitude} = this.config;
    const style = {};
    if (Number.isFinite(boldMagnitude) && value >= boldMagnitude) style.fontWeight = "700";
    if (useColour && Array.isArray(magnitudeColours)) {
      const bands = magnitudeColours.filter(b => Number.isFinite(b?.min) &&
        typeof b.colour === "string" && b.colour.trim()).sort((a,b) => b.min - a.min);
      const match = bands.find(b => value >= b.min) || bands.at(-1);
      if (match) style.color = match.colour;
    }
    return style;
  },
  getStyles() { return ["MMM-Earthquake.css"]; },
  start() {
    this.seen = new Map();
    this.clock = new Intl.DateTimeFormat("en-GB", {timeStyle:"medium"});
    this.resume();
  },
  resume() {
    clearInterval(this.timer);
    clearInterval(this.tick);
    const {latitude,longitude,radiusKm,significantMagnitude,alertDuration} = this.config;
    this.badRegion = radiusKm !== 0 && !(Number.isFinite(radiusKm) && radiusKm>0 &&
      Number.isFinite(latitude) && Math.abs(latitude)<=90 &&
      Number.isFinite(longitude) && Math.abs(longitude)<=180);
    if (this.badRegion) return;
    this.tick = setInterval(()=> {
      if (this.result && (Date.now()>=this.nextChange ||
        (this.config.timeMode!=="absolute" && Date.now()-this.drawn>=60000))) this.updateDom(0);
    },1000);
    const refresh = () => {
      const {maxEntries, minMagnitude} = this.config;
      this.sendSocketNotification("EQ_GET", {
        id: this.identifier, latitude,longitude,radiusKm,significantMagnitude,
        alertDuration: Math.min(86400000,alertDuration), maxEntries: Math.max(1, Math.floor(maxEntries) || 5),
        minMagnitude: Number.isFinite(minMagnitude) ? minMagnitude : 2
      });
    };
    refresh();
    this.timer = setInterval(refresh, Math.max(60000, Number(this.config.updateInterval) || 60000));
  },
  suspend() { clearInterval(this.tick); clearInterval(this.timer); },
  socketNotificationReceived(name, data) {
    if (name !== "EQ_RESULT" || data.id !== this.identifier) return;
    this.failed = !!data.error;
    if (!this.failed) {
      for (const [id,at] of this.seen) if (at < data.fetched-86400000) this.seen.delete(id);
      for (const q of data.rows) {
        if (!this.seen.has(q.id)) {
          this.seen.set(q.id,data.fetched);
          if (this.result && q.time>data.fetched-86400000) q.newUntil=data.fetched+this.config.highlightDuration;
        } else {
          q.newUntil=this.result?.rows.find(old=>old.id===q.id)?.newUntil;
        }
      }
      this.result = data;
    }
    this.updateDom(0);
  },
  getHeader() {
    let title = this.data.header || "Earthquakes";
    if (this.result && this.config.showUpdateTime) title += " (" + this.clock.format(this.result.fetched) + ")";
    return title + (this.failed ? " · Offline" : "");
  },
  getDom() {
    const root = document.createElement("div");
    root.className = "eq-list";
    root.style.width = this.config.width;
    const add = (parent, cls, value = "") => {
      const el = document.createElement("div");
      el.className = cls;
      el.textContent = value;
      parent.appendChild(el);
      return el;
    };
    if (this.badRegion) {
      add(root,"eq-note","Check latitude, longitude and radiusKm");
      return root;
    }
    if (!this.result) {
      add(root,"eq-note",this.failed ? "USGS unavailable · retrying" : "Loading earthquakes…");
      return root;
    }
    const now = this.drawn = Date.now();
    this.nextChange = Infinity;
    const {alert, count, strongest} = this.result;
    const {timeMode,showStatistics,showSignificantAlert,alertDuration,highlightNew,showTsunamiInfo} = this.config;
    if (showSignificantAlert && alert && now < alert.time + Math.min(alertDuration,86400000)) {
      this.nextChange = alert.time + Math.min(alertDuration,86400000);
      const banner = add(root,"eq-alert");
      const value = add(banner,"","M"+alert.mag.toFixed(1));
      Object.assign(value.style,this.magnitudeStyle(Number(alert.mag.toFixed(1))));
      add(banner,"eq-place",alert.place);
      add(banner,"",this.clock.format(alert.time).slice(0,5));
    }
    let info = false;
    const row = (heading = false) => add(root,"eq-row" + (heading ? " eq-label" : "") +
      (this.config.showDepth ? " eq-depth" : ""));
    const labels = row(true);
    add(labels,"","Mag");
    add(labels,"eq-place","Location");
    if (this.config.showDepth) add(labels,"","Depth (km)");
    add(labels,"",timeMode==="relative" ? "Age" : "Time");
    for (const q of this.result.rows) {
      const line = row();
      if (highlightNew && q.newUntil>now) {
        line.classList.add("eq-new");
        this.nextChange=Math.min(this.nextChange,q.newUntil);
      }
      const mag = add(line,"eq-mag",q.mag.toFixed(1));
      Object.assign(mag.style, this.magnitudeStyle(Number(mag.textContent)));
      const place = add(line,"eq-place",q.place);
      place.title = q.place;
      if (showTsunamiInfo && q.tsunami) {
        info = true;
        const link = document.createElement("a");
        link.href="https://www.tsunami.gov/";
        link.target="_blank";
        link.rel="noopener noreferrer";
        link.title="Tsunami information";
        link.textContent="≋ ";
        link.className="eq-wave";
        place.prepend(link);
      }
      if (this.config.showDepth) add(line,"",Number.isFinite(q.depth) ? Math.round(q.depth) : "—");
      const date = new Date(q.time);
      const today = date.toDateString() === new Date().toDateString();
      const mins = Math.max(0,Math.floor((now-q.time)/60000));
      const age = mins<1 ? "now" : (mins<60 ? mins+"m" : mins<1440 ?
        Math.floor(mins/60)+"h "+mins%60+"m" : Math.floor(mins/1440)+"d "+Math.floor(mins/60)%24+"h");
      const clock = this.clock.format(date).slice(0,5);
      const absolute = (today ? "" : date.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" ")+clock;
      const time = add(line,"eq-time",timeMode==="relative" ? age :
        timeMode==="both" ? clock+" ("+age+")" : absolute);
      if (timeMode==="both") root.style.setProperty("--eq-time","146px");
      else if (timeMode==="relative") root.style.setProperty("--eq-time","80px");
      else if (!today) root.classList.add("eq-history");
      time.title = date.toLocaleString();
    }
    if (!this.result.rows.length) add(root,"eq-note","No matches in the past " + (this.result.partial ? "24 hours" : "30 days"));
    if (showStatistics) {
      const label = this.config.radiusKm ? this.config.radiusKm+" km" : "Worldwide";
      add(root,"eq-stats",label+" · 24h · "+count+(count===1 ? " quake" : " quakes")+
        " > M"+this.config.minMagnitude+(count ? " · Strongest M"+strongest.toFixed(1) : ""));
    }
    if (info) add(root,"eq-info","≋ Tsunami information link only · No warning status shown");
    if (this.failed) add(root,"eq-note","USGS unavailable · showing saved results");
    else if (this.result.partial) add(root,"eq-note","Only the last 24 hours available");
    return root;
  }
});
