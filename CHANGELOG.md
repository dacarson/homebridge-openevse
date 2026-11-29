# Changelog

## 1.1.0

- `host` is now optional. Without it, the plugin finds the charger automatically from its mDNS/Bonjour advertisement (`_openevse._tcp`), using the advertised port and HTTP/HTTPS setting. The charger is remembered by its unique chip ID, and the plugin follows it to a new address after a DHCP change. Set `host` to skip discovery, for example when the charger is on another subnet. Existing configs with `host` behave as before.
- New dependency: `bonjour-service`.
- Fix WebSocket connection retry loops that could cause infinite retries
- Add configuration validation for host, chargeNowCurrent and pollingIntervalSeconds
- Improve null safety in accessory methods to prevent crashes
- Enhance error handling with more detailed logging including charger host information
- Update documentation with troubleshooting guidance
- Fix turning charging off when there is no manual override to release (and reading a missing override). A change to the HTTP client earlier in this release made these normal "nothing to release" / "no override" responses throw errors.
- Fix Matter `electricalEnergyMeasurement` updates being rejected on newer Homebridge with `Constraint "min startTimestamp + 1"`. The first periodic-energy report could have `endTimestamp == startTimestamp` when it landed in the same second as registration; periods are now only sent once they span at least one second, and the window reopens if the clock steps backwards.

## 1.0.2

- Build against Homebridge 2.x (`devDependencies.homebridge` is now `^2.1.0`, matching the `>=2.1.0` requirement Matter support needs).
- Drop the separate `hap-nodejs` peer and dev dependency. `Perms`/`Formats` and the `Characteristic` type now come from `homebridge`, so users no longer install a second copy of HAP-NodeJS alongside Homebridge's own.
- Fix the Eve temperature graph sitting flat at 0 °C / 32 °F. History entries now store the charger temperature, and it's sent to Eve.
- Fix Eve history energy. Power above 6,553.5 W wrapped around in Eve history (9.2 kW was recorded as about 2.6 kW), because the history format stores watts x 10 in 16 bits. History power is now capped at 6,553.5 W, so Eve's history graph and its kWh totals are capped there too. Live consumption, Total Consumption and Apple Home Energy are unaffected. History now gets one entry per 10 minutes with the average power over that window, instead of one on every poll.
- After upgrading, clear the old, incorrect history entries in the Eve app with **Edit** on the history list. See [Eve history](README.md#eve-history) in the README.

## 1.0.1

- First public release on npm.
- Matter accessory now reports the charger's real serial number and model, instead of the fixed "Home Flex" model. Registration waits until the charger's details are known.
- Limit the Matter serial number and model to 32 characters.

## 1.0.0

- Pin the `hap-nodejs` dev dependency to match Homebridge's so a clean install builds.

## 0.1.0

- Initial release: successor to homebridge-chargepoint for OpenEVSE chargers.
- Local HTTP API + `/ws` WebSocket (no cloud account).
- Eve Energy outlet (W, A, V, lifetime kWh from the charger's meter) with fakegato history.
- On = manual override "charge now" (auto-released on unplug); Off releases it or pauses automatic charging.
- Optional EVSE temperature sensor; EVSE errors set its Status Fault.
- Optional Apple Home Energy view via Matter (carried over from homebridge-chargepoint 1.3.0).
- `evePowerUpdates` throttling carried over from homebridge-chargepoint 1.3.0.
