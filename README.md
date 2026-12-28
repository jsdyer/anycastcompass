# Anycast Compass

Replay Canadian DNS queries on a map. See which city codes answered the same K-root address, compare dates and download RIPE Atlas observations.

Open https://coolcode.ca/anycastcompass/

The first screen names the two reply cities from the saved comparison. Choose a province or use **Play both tests** to follow the replies. Individual measurements put the reported identifier, time and source before the full fields. The date comparison, public resolver view and hosting simulator start with their controls. Keep map, archive and measurement links independent of this layout.

<!-- coolcode:guide -->
Press Play both tests to follow two envelopes to the same address. The replies can name different cities even when both devices are in one province. Pause, move through the four steps or try another region. On the Canada map, switch devices and follow the dashed line. The address stays fixed at 193.0.14.129 even when a different city answers. A dashed region button opens a coverage note when no test was recorded there. Read across each row to see whether the same city answered that device all hour. Compare rows to see whether another device got a different city. Select a result to see the server name and round-trip time. K-root is one of 13 DNS root services. Many servers share its address through anycast. For example, ca-van in a K-root reply identifies Vancouver in the operator’s directory. Compare dates to see which probes received different city codes. These samples cannot reveal the packet path or predict which server your own resolver would reach.
Try hosting a K-root copy, changing the route and using cached directions. Compare the host’s own expenses with RIPE NCC’s separate DNS budget. Open IX Ledger from the K-root explanation or hosting example to compare Canadian exchange listings for AS25152. A probe’s reply identifies its answering server.
Public DNS from Halifax and Vancouver — How quickly did the same probes hear back from two resolvers? Compare replies and usable answers separately. A resolver can refuse a query very quickly.
<!-- /coolcode:guide -->

## Hosting costs

[RIPE’s peering policy](https://www.ripe.net/analyse/dns/k-root/k-root-peering-policy/) identifies AS25152 as the origin network. The [IX Ledger comparison](https://coolcode.ca/ix-ledger/?network=AS25152#network) uses independent PeeringDB snapshots. Neither the listing nor the reply traces a packet through a particular exchange.

[Who pays to host K-root?](https://coolcode.ca/anycastcompass/hosting-k-root/) illustrates four fictional routing and cache cases. It sends no DNS query. The CAD estimate uses only user-entered local costs. No inputs are saved or transferred. The independent 2026 euro amounts cover the combined DNS and K-root activity in [RIPE-850 section 2.4](https://www.ripe.net/publications/docs/ripe-850/). Review the plan, [hosting FAQ](https://hosted-dns.ripe.net/faq/) and [technical requirements](https://hosted-dns.ripe.net/requirements/) annually. The build prints a reminder after the budget year. Update the dated copy and reminder together. These sources are independent of the daily observation refresh.

## Playing back a query

[Replay a query](https://coolcode.ca/anycastcompass/#play) to the [K-root IPv4 address](https://www.iana.org/domains/root/servers). Tap a region again to cycle through probes and reported codes. The network selector and time slider expose each saved query, including missing TXT answers. **Inspect this measurement** opens the matching record and uses its archived capture after the daily update. The explorer below still covers all 13 roots.

All 13 regions stay selectable. For example, [open Prince Edward Island](https://coolcode.ca/anycastcompass/?region=PEI#map-panel). A dashed button means the selected hour lacks an assigned K-root observation there. This can happen when no selected device maps to the region or when a selected device has no recorded test for that root. Approximate coordinates and simplified coastlines can leave a device unassigned. The map never substitutes a neighbouring province. A recorded test with an unidentified city still appears in its region. Subsequent builds automatically enable replays wherever new tests appear. The optional `region` parameter accepts the two-letter region code or PEI.

The [saved Manitoba example](https://coolcode.ca/anycastcompass/?example=manitoba#map-panel) uses the archived 5 December 2026 capture. Probe 13685 received the Miami code in all 15 tests, while probe 12093 received Amsterdam in all 15. Both locations are estimates. The named cities identify replies. They do not establish the physical route. Grey blocks count tests without an identifiable city.

The four steps show the devices, outgoing questions, returning city codes and measured round trips. Playback groups independent tests for illustration. The envelopes take the same time on screen, regardless of the measured times. Each step can be selected directly. Reduced motion keeps the envelopes stationary during each step. Expand the evidence below the comparison for exact times and links to the individual records. The compact embed starts with the Canada map collapsed when a comparison is available.

The opening comparison uses two devices on different networks in one estimated region, with different known city codes. It prefers one Canadian and one international code, then the closest observation times. The example updates with each capture and disappears when no pair qualifies. It shows what those two devices observed. It does not rank providers.

The packet animation runs at a fixed illustrative speed. Only the displayed round-trip time comes from the measurement. Regions are estimates. The address printed on the line is the destination of every query. The city below it comes from the reply. If a test has no identifiable city the line stops at the address. The terminal buttons are labels from RIPE's directory and their order has no geographic meaning. One user may see different server codes on different networks. The query starts at a volunteer probe and never uses your device's DNS settings.

The normal offline build runs `scripts/replay.py` against the latest validated capture and the reviewed city lookup in `scripts/compare.py`. It projects and simplifies the bundled Natural Earth boundaries and writes the map, latest replay and a separate replay built from the pinned archive. Probes without a known region stay in the explorer. Unrecognized answers never get a guessed city. To extend the lookup, verify codes against RIPE's directories below, edit `CITIES`, run the tests and build, then publish through the normal Pages workflow. The compact `?embed=1#play` view uses the same data and skips the full explorer download.

## Sources and interpretation

This tool retrieves existing RIPE Atlas built-in IPv4 hostname.bind DNS measurements for all 13 root letters. It creates no new measurements and does not require credits or a private API key.

Up to 50 public connected Canadian probes are selected reproducibly: first geographical coverage by estimated province, then ASN diversity. One completed UTC hour is captured per daily run. Missing TXT answers stay explicit.

The instance is the returned hostname.bind TXT string. It can identify a serving node but does not necessarily identify a city or physical facility. Changes are measured only within the same probe/root/address-family series.

[RIPE NCC operates K-root](https://www.ripe.net/analyse/dns/k-root/). For K-root only, the site groups matching server names by a reviewed city code from the [RIPE NCC hosted node directory](https://hosted-dns.ripe.net/nodes/) and [core node list](https://www.ripe.net/analyse/dns/k-root/k-root-peering-policy/). One probe contributes once to each recognized city code it reported in the window. A city change requires a single recognized code on both sides. Future identifiers absent from this lookup are labelled unmapped. The comparison preserves the original names and does not reconstruct packet paths or observations between captures.

Province is estimated from RIPE’s obfuscated coordinates and Natural Earth boundaries. Volunteer probes, ASN diversity sampling and one-hour windows are not a representative sample of Canadian users or all traffic.

## Collection and archive

Schedule: **Daily** (`47 12 * * *`, UTC). GitHub schedules are best effort. Scheduled and manual runs collect, validate, commit dated snapshots and deploy. A first code push also collects if no saved dataset exists. Other code pushes rebuild the saved dataset offline.

`data/current.json` contains the latest normalized source records and metadata. `archive/YYYY-MM/*.json.gz` retains distinct captured versions; `data/history.json` lists them. Identical data checks update the check time without manufacturing a change. An initial capture is labelled baseline. Archive data is tracked in Git and does not expire with Actions artifacts. The site has snapshot selection, filtering, source detail, CSV export and an RSS change feed.

The default build needs no network. Failed source validation does not replace the published dataset. Optional `HEALTHCHECKS_PING_URL` sends start/success/failure pings for collection runs; no accuracy email is implied.

```sh
python3 -m pip install -r requirements.txt
python3 scripts/collect.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
```

## Privacy

Search and filters are local to the browser; no upstream request is made by filtering. Public data collection runs in GitHub Actions. The shared CoolCode counter records aggregate page opens, without searches or filter values. The explorer and collector run without Cloudflare changes. To enable shared visit counts and private issue reports, add `anycastcompass` to the existing `coolcode-visitor-api` Worker’s `toolList` and deploy it, if not already registered. See the [batch setup notes](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tier1-tools.md).

## Software and attribution

Application code is MIT licensed; upstream data retains its original licence and attribution. Follow the source links for original records and terms.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/anycastcompass/actions) with the [published freshness data](https://coolcode.ca/anycastcompass/data/current.json).
<!-- /schedule-reliability -->

The public resolver comparison is a dated study. Run python scripts/resolver_pairs.py to fetch the five RIPE Atlas series for the fixed probe groups. Approximate centres (lon, lat) were (−63.575, 44.648) and (−123.121, 49.282). The compact JSON rows contain city, public probe ID, zero-based UTC day from 1 December 2026 and measurement ID mapped to Unix seconds and [milliseconds, RCODE, answered] or null. Never infer a serving city from RTT.
