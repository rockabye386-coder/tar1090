// Live ADS-B for standalone/static hosting (no local readsb).
// Direct browser reads of adsb.lol, adsb.fi, and OpenSky fail CORS
// (no Access-Control-Allow-Origin; OpenSky only allows its own site).
// airplanes.live sends Access-Control-Allow-Origin: * but requires an API key.
// When a direct read fails, the same feeds are fetched through CORS relays
// that do send that header. A real receiver.json still uses fetchData's
// local path and never calls this.
"use strict";

(function () {
    const RELAY = 'https://allorigins.hexlet.app/raw?url=';
    const SKYTRACE = 'https://skytraceapp.skytracewebapp.workers.dev/v2/point/';
    const MIN_NM = 20;
    const MAX_NM = 250;

    let busy = false;
    let directBlocked = false;
    let lastLat = null;
    let lastLon = null;
    let lastDist = 100;
    let lastZoom = null;
    const coolUntil = {};

    function relay(url) {
        return RELAY + encodeURIComponent(url);
    }
    function area() {
        let lat = (typeof DefaultCenterLat === 'number') ? DefaultCenterLat : 40.56;
        let lon = (typeof DefaultCenterLon === 'number') ? DefaultCenterLon : -73.66;
        let dist = 100;
        let zoom = null;
        try {
            if (typeof OLMap !== 'undefined' && OLMap) {
                const c = ol.proj.toLonLat(OLMap.getView().getCenter());
                lon = c[0];
                lat = c[1];
                zoom = OLMap.getView().getZoom();
                const extent = OLMap.getView().calculateExtent(OLMap.getSize());
                const bl = ol.proj.toLonLat([extent[0], extent[1]]);
                const tr = ol.proj.toLonLat([extent[2], extent[3]]);
                const latNm = Math.abs(tr[1] - bl[1]) * 60;
                const lonNm = Math.abs(tr[0] - bl[0]) * 60 * Math.max(0.2, Math.abs(Math.cos(lat * Math.PI / 180)));
                dist = 0.5 * Math.max(latNm, lonNm);
            }
        } catch (e) { /* keep the default box */ }
        if (!isFinite(dist) || dist < MIN_NM) dist = MIN_NM;
        if (dist > MAX_NM) dist = MAX_NM;
        return { lat: lat, lon: lon, dist: Math.round(dist), zoom: zoom };
    }
    function moved() {
        if (lastLat == null) return false;
        const a = area();
        const dLat = (a.lat - lastLat) * 60;
        const dLon = (a.lon - lastLon) * 60 * Math.cos(lastLat * Math.PI / 180);
        const dist = Math.sqrt(dLat * dLat + dLon * dLon);
        const zoomJump = lastZoom != null && a.zoom != null && Math.abs(a.zoom - lastZoom) >= 1;
        return zoomJump || dist > Math.max(8, lastDist * 0.35);
    }
    function sources(a) {
        const lat = a.lat.toFixed(4);
        const lon = a.lon.toFixed(4);
        const dist = a.dist;
        const stamp = Date.now();
        const fi = 'https://opendata.adsb.fi/api/v2/lat/' + lat + '/lon/' + lon + '/dist/' + dist + '?_=' + stamp;
        const lol = 'https://api.adsb.lol/v2/point/' + lat + '/' + lon + '/' + dist;
        const list = [];
        if (!directBlocked) {
            list.push({ id: 'adsb.fi', url: fi, direct: true, home: 'https://adsb.fi/', ms: 2500 });
            list.push({ id: 'adsb.lol', url: lol, direct: true, home: 'https://adsb.lol/', ms: 2500 });
        }
        list.push({ id: 'adsb.fi', url: relay(fi), home: 'https://adsb.fi/', ms: 8000 });
        list.push({ id: 'adsb.lol', url: relay(lol), home: 'https://adsb.lol/', ms: 8000 });
        list.push({
            id: 'adsb.lol',
            url: SKYTRACE + lat + '/' + lon + '/' + dist,
            home: 'https://adsb.lol/',
            ms: 8000,
        });
        const nowMs = Date.now();
        return list.filter(function (s) { return !(coolUntil[sourceKey(s)] > nowMs); });
    }
    function sourceKey(s) {
        if (s.url.indexOf('workers.dev') !== -1) return 'skytrace';
        if (s.url.indexOf('hexlet.app') !== -1) return s.id + ':relay';
        return s.id + ':direct';
    }
    function normalize(json) {
        if (!json || typeof json !== 'object') return null;
        if (typeof json.contents === 'string') {
            try { json = JSON.parse(json.contents); } catch (e) { return null; }
        }
        const aircraft = json.aircraft || json.ac;
        if (!Array.isArray(aircraft)) return null;
        let ts = Number(json.now);
        if (!isFinite(ts) || ts < 1e9) ts = Date.now() / 1000;
        if (typeof now === 'number' && ts <= now) ts = now + 0.05;
        return {
            now: ts,
            messages: json.messages || json.msg || aircraft.length,
            aircraft: aircraft,
        };
    }
    function label(src, count) {
        const pre = document.getElementById('decoder_pre');
        const link = document.getElementById('decoder_link');
        const ver = document.getElementById('decoder_version');
        if (pre) pre.textContent = 'live:';
        if (link) {
            link.textContent = src.id;
            link.setAttribute('href', src.home);
        }
        if (ver) ver.textContent = count + '';
    }
    function withTimeout(ms) {
        const ctrl = new AbortController();
        const timer = setTimeout(function () { ctrl.abort(); }, ms);
        return { signal: ctrl.signal, done: function () { clearTimeout(timer); } };
    }
    function tryOne(src) {
        const timer = withTimeout(src.ms);
        return fetch(src.url, { cache: 'no-store', mode: 'cors', signal: timer.signal }).then(function (res) {
            timer.done();
            if (res.status === 429 || res.status === 403 || res.status >= 500) {
                const retry = parseInt(res.headers.get('retry-after') || '', 10);
                coolUntil[sourceKey(src)] = Date.now() + ((isFinite(retry) && retry > 0) ? retry * 1000 : 20000);
                return null;
            }
            if (!res.ok) return null;
            return res.json().then(normalize).catch(function () { return null; });
        }).catch(function () {
            timer.done();
            if (src.direct) directBlocked = true;
            return null;
        });
    }
    function ingest(src, data, view) {
        pendingFetches++;
        try {
            fetchDone.call({ urlIndex: 0 }, data);
        } catch (e) {
            console.error(e);
        }
        jQuery("#update_error").css('display', 'none');
        lastLat = view.lat;
        lastLon = view.lon;
        lastDist = view.dist;
        lastZoom = view.zoom;
        label(src, data.aircraft.length);
        window.publicFeedStatus = {
            provider: src.id,
            count: data.aircraft.length,
            direct: !src.url.startsWith(RELAY) && src.url.indexOf('workers.dev') === -1,
            distNm: view.dist,
        };
    }
    function run(list, i, view) {
        if (i >= list.length) {
            busy = false;
            jQuery("#update_error").css('display', 'none');
            return;
        }
        tryOne(list[i]).then(function (data) {
            if (data && data.aircraft && data.aircraft.length) {
                ingest(list[i], data, view);
                busy = false;
                return;
            }
            // A direct CORS failure blocks the rest of the direct attempts.
            const next = (list[i].direct && directBlocked)
                ? list.findIndex(function (s, idx) { return idx > i && !s.direct; })
                : i + 1;
            run(list, next < 0 ? list.length : next, view);
        });
    }
    function fetchFeed() {
        if (!standaloneMode || busy) return;
        const view = area();
        const list = sources(view);
        if (!list.length) return;
        busy = true;
        run(list, 0, view);
    }

    window.PublicFeed = {
        fetch: fetchFeed,
        moved: moved,
    };
})();
