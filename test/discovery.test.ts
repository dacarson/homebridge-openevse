import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { chargerFromService } from '../src/openevse/discovery';
import { OpenEvseClient } from '../src/openevse/client';

const svc = (over: Record<string, unknown> = {}) => ({
  name: 'openevse-1a2b',
  host: 'openevse-1a2b.local',
  port: 80,
  txt: { type: 'openevse_wifi_v1', version: '5.1.5', id: 'c45bbe1a2b3c', ssl: '0' },
  addresses: ['fe80::1', '192.168.1.42'],
  ...over,
});

describe('chargerFromService', () => {
  it('uses the TXT id, the IPv4 address and the advertised port', () => {
    assert.deepEqual(chargerFromService(svc({ port: 8080 })), {
      id: 'c45bbe1a2b3c',
      name: 'openevse-1a2b',
      baseUrl: 'http://192.168.1.42:8080',
    });
  });

  it('uses https when ssl=1', () => {
    assert.equal(chargerFromService(svc({ port: 443, txt: { id: 'x', ssl: '1' } }))?.baseUrl, 'https://192.168.1.42:443');
  });

  it('falls back to the answering address, then the .local name', () => {
    const referer = { address: '10.0.0.7', family: 'IPv4', port: 5353, size: 0 };
    assert.equal(chargerFromService(svc({ addresses: [], referer }))?.baseUrl, 'http://10.0.0.7:80');
    assert.equal(chargerFromService(svc({ addresses: [] }))?.baseUrl, 'http://openevse-1a2b.local:80');
  });

  it('ignores services without an id', () => {
    assert.equal(chargerFromService(svc({ txt: {} })), null);
    assert.equal(chargerFromService(svc({ txt: undefined })), null);
  });
});

describe('OpenEvseClient.setHost', () => {
  it('re-points the HTTP and WebSocket URLs', () => {
    const c = new OpenEvseClient({ host: 'http://192.168.1.42:80' });
    c.setHost('https://192.168.1.50:443/');
    assert.equal(c.baseUrl, 'https://192.168.1.50:443');
    assert.equal(c.wsUrl, 'wss://192.168.1.50:443/ws');
  });
});
