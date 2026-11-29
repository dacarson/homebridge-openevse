import { Bonjour } from 'bonjour-service';
import type { Browser, Service } from 'bonjour-service';

/** An OpenEVSE charger found from its `_openevse._tcp` mDNS advertisement. */
export interface DiscoveredCharger {
  /** Chip ID from the TXT record: unique per unit, stable across renames and DHCP changes. */
  id: string;
  /** mDNS instance name, i.e. the charger's hostname (openevse-xxxx by default). */
  name: string;
  /** http(s)://address:port, built from the advertised address, port and `ssl` flag. */
  baseUrl: string;
}

/** Turns a browsed service into a charger, or null if it lacks what we need. */
export function chargerFromService(svc: Pick<Service, 'name' | 'host' | 'port' | 'txt' | 'addresses' | 'referer'>):
  DiscoveredCharger | null {
  const txt = (svc.txt ?? {}) as Record<string, unknown>;
  const id = typeof txt.id === 'string' ? txt.id.trim() : '';
  if (!id || !svc.port) return null;
  const ssl = txt.ssl === '1' || txt.ssl === 'true';
  const ipv4 = (a?: string) => !!a && /^\d{1,3}(\.\d{1,3}){3}$/.test(a);
  // Prefer the advertised IPv4 address, then the address the answer came from,
  // and only then the .local name (which needs the OS resolver to support mDNS).
  const host = svc.addresses?.find(ipv4)
    ?? (ipv4(svc.referer?.address) ? svc.referer!.address : undefined)
    ?? svc.host?.replace(/\.$/, '');
  if (!host) return null;
  return { id, name: svc.name || host, baseUrl: `${ssl ? 'https' : 'http'}://${host}:${svc.port}` };
}

/**
 * Browses for `_openevse._tcp` services, which the OpenEVSE WiFi firmware advertises
 * as soon as it is on the network. Reports every charger it sees (and changes to one).
 */
export class OpenEvseDiscovery {
  private bonjour?: Bonjour;
  private browser?: Browser;

  constructor(
    private readonly onCharger: (charger: DiscoveredCharger) => void,
    private readonly onError: (err: unknown) => void = () => undefined,
  ) {}

  start(): void {
    if (!this.bonjour) this.bonjour = new Bonjour({}, (err: unknown) => this.onError(err));
    this.browser?.stop();
    const browser = this.bonjour.find({ type: 'openevse' });
    const report = (svc: Service) => {
      const charger = chargerFromService(svc);
      if (charger) this.onCharger(charger);
    };
    browser.on('up', report);
    browser.on('srv-update', report);
    browser.on('txt-update', report);
    this.browser = browser;
  }

  /**
   * Browse again from scratch. The browser only reports a service once, and not when
   * just its address changes, so a fresh browse is how a new DHCP address is picked up.
   */
  refresh(): void {
    if (this.bonjour) this.start();
  }

  stop(): void {
    this.browser?.stop();
    this.browser = undefined;
    this.bonjour?.destroy();
    this.bonjour = undefined;
  }
}
