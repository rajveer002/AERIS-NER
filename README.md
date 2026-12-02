# AERIS-NER | Landslide research and geospatial decision support

**UNFINISHED / research prototype.** An independent, AI-assisted student project for Northeast India. The original phase-one project investigated landslide risk; this release provides a genuinely usable earthquake catalog explorer while the landslide research remains unfinished.

[Open the web explorer](https://rajveer002.github.io/AERIS-NER/)

## What works

- USGS global M2.5+ 30-day earthquake feed, with an explicitly dated bundled snapshot when upstream access fails.
- Eight Northeast Indian reference cities plus manually entered coordinates; radius, magnitude and time-window filtering; deterministic sorting and paginated results.
- Great-circle epicenter distances, depths, IST origin times, review status, official event links and JSON export with provenance.
- Validation, duplicate handling and rejection of non-earthquake records. Coordinates stay in the browser; no location permissions or third-party analytics.
- Static, no-account web deployment and a preserved local FastAPI research scaffold.

## Run and verify

Requires Python 3 for local hosting and Node.js 20+ for browser-module tests.

```bash
python -m http.server 8000 --directory docs
# Open http://localhost:8000
node --test tests/catalog.test.mjs
```

The browser queries the official USGS feed directly; if it fails, the app retains the saved snapshot and explicitly states the source and catalog generation time. Time windows are anchored to the selected catalog, not the user's wall clock. The snapshot is not automatically refreshed in the repository. The catalog can omit earthquakes, especially small local events, and records may be revised. The city centers are approximate reference points, not user locations.

## Safety and research boundaries

This is **not** an earthquake prediction, earthquake early-warning, landslide prediction or emergency response service. Magnitude and epicenter distance are not shaking intensity, damage or hazard. Do not rely on this tool for safety decisions. The original hardcoded landslide demo is isolated from the public UI and explicitly illustrative. No AI model is claimed to have been trained or validated. Future work requires independent review and authoritative regional rainfall, terrain, geology and field datasets.

Sources: [USGS GeoJSON feed documentation](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php), [USGS developer resources](https://earthquake.usgs.gov/data/software/), [India National Center for Seismology](https://seismo.gov.in/). USGS records are attributed to the source and original event pages.

## Original backend scaffold (unfinished)

```bash
python -m pip install -r backend/requirements.txt httpx pytest
python -m pytest tests/test_api.py
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8001
```

The backend is not required by the static website. It retains health and clearly labeled demo endpoints, not validated hazard assessment. Do not expose it as an operational warning system.

## Browser verification

The optional smoke test exercises the browser with deterministic USGS-shaped responses and a simulated upstream failure, checking the filters, event links, export availability, pagination, provenance and exact 1200px/390px viewports.

```bash
python browser_smoke.py --browser /path/to/chromium
```

This is not an independent scientific validation or a guarantee of continuous upstream access.

## Interactive geospatial interface

[Original project video](https://youtu.be/mhWP9C1C5-8) is the earlier design reference. This rebuilt interface uses MapLibre GL JS 4.7.1, OpenFreeMap (OpenStreetMap-based geography) and AWS Terrarium elevation tiles. India and region camera transitions, chronological recorded-event playback, epicenter selection and optional 3D terrain are included. The optional rain animation is illustrative only, not observed rainfall or a risk forecast. Map tiles require internet access; the catalog table remains usable if WebGL or tiles fail. The map browser smoke test uses a controlled local basemap and simulated upstream responses; external map and elevation endpoints were separately reachable during development, but full live terrain rendering has not been verified.

MapLibre license is included under docs/vendor; basemap and elevation attribution is displayed in the map.

## Map-first operations workspace

Rebuilt from the original demonstration screenshots: map-first dark workspace, India/NER/pilot-terrain camera presets, layer visibility controls, compact operations sidebar, chronological earthquake playback, and a controllable 12-hour synthetic rainfall scenario. Scenario rainfall, soil saturation, temperature and displacement are illustrative inputs, not measured conditions or a landslide model. No risk index, historical match percentage, transport status or exposed population is fabricated. The pilot view uses approximate Meghalaya corridor coordinates and Terrarium elevation, not optical satellite imagery. Catalog provenance, filters and official records remain available.

## Original project specification

Originally proposed by **The Builders** for SIH26001, TEKATHON-5.0 (2026). Observe environmental and terrain signals; assess with an explainable index and historical evidence; inspect infrastructure exposure; simulate response scenarios. The present implementation is unfinished: the earthquake layer is supplementary; no calibrated landslide risk score, historical similarity, or infrastructure exposure estimate is available yet.

The pilot weather panel uses Open-Meteo grid-model estimates for an approximate Meghalaya reference point. It totals rain only through the last completed model hour, rejects missing intervals rather than treating them as zero, displays volumetric surface soil water (not percent saturation), and distinguishes fresh source responses, dated offline snapshots, and separate synthetic simulations. Ground displacement is not measured.

Reference resources from the original proposal: [GSI Bhusanket](https://bhusanket.gsi.gov.in/), [ISRO Landslide Atlas](https://www.isro.gov.in/Landslide_Atlas_India.html), [NDMA SACHET](https://sachet.ndma.gov.in/), [Open-Meteo](https://open-meteo.com/). The first three are reference links, not integrated data feeds.

## Explainable scenario assessment (simulation only)

The exercise index reproduces the original proposal's 0?100 explanatory interaction without presenting arbitrary weights as scientific risk. The three contributions are 40 ? min(1, rain/180), 35 ? saturation/100, and 25 ? min(1, displacement/12). All inputs are synthetic; temperature is displayed for context but not scored. The function rejects REAL and OFFLINE modes. No thresholds, probabilities, operational advice, historical match scores, or ground-sensor measurements are claimed. The weights require independent calibration before any real assessment could be considered.

Infrastructure data readiness: an attempted bounded OpenStreetMap Overpass extraction returned an HTTP 406 at the primary endpoint and timed out at the alternate endpoint. No verified inventory was obtained, so infrastructure exposure remains unavailable; the UI links to authoritative reference resources without claiming integration. The map-first desktop workspace now constrains sidebar scrolling separately from the map.
