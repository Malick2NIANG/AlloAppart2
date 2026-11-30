import { describe, expect, it } from 'vitest';
import { buildServerActionsExperimentalConfig } from './serverActionsConfig';

describe('buildServerActionsExperimentalConfig', () => {
  it('ne retourne rien si ALLOW_DEV_TUNNELS est absent', () => {
    expect(buildServerActionsExperimentalConfig({})).toBeUndefined();
  });

  it('ne retourne rien si ALLOW_DEV_TUNNELS a une autre valeur', () => {
    expect(buildServerActionsExperimentalConfig({ ALLOW_DEV_TUNNELS: 'false' })).toBeUndefined();
    expect(buildServerActionsExperimentalConfig({ ALLOW_DEV_TUNNELS: '1' })).toBeUndefined();
    expect(buildServerActionsExperimentalConfig({ ALLOW_DEV_TUNNELS: 'TRUE' })).toBeUndefined();
  });

  it("n'ouvre que localhost:3000 et *.devtunnels.ms quand ALLOW_DEV_TUNNELS vaut 'true'", () => {
    expect(buildServerActionsExperimentalConfig({ ALLOW_DEV_TUNNELS: 'true' })).toEqual({
      serverActions: { allowedOrigins: ['localhost:3000', '*.devtunnels.ms'] },
    });
  });
});
