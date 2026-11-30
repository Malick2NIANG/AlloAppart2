import { describe, expect, it } from 'vitest';
import { injectBuildId } from './inject-sw-build-id.mjs';

describe('injectBuildId', () => {
  it('remplace CACHE_VERSION par le build id fourni', () => {
    const source = "const x = 1;\nconst CACHE_VERSION = 'alloappart-v1';\nconst y = 2;\n";
    const result = injectBuildId(source, 'abc123');
    expect(result).toContain("const CACHE_VERSION = 'alloappart-abc123';");
    expect(result).not.toContain('alloappart-v1');
  });

  it('ne modifie rien si CACHE_VERSION est absent', () => {
    const source = 'const other = 1;\n';
    expect(injectBuildId(source, 'abc123')).toBe(source);
  });

  it('ne touche pas le reste du fichier', () => {
    const source = "const a = 1;\nconst CACHE_VERSION = 'alloappart-v1';\nconst b = () => a + 1;\n";
    const result = injectBuildId(source, 'xyz');
    expect(result).toBe("const a = 1;\nconst CACHE_VERSION = 'alloappart-xyz';\nconst b = () => a + 1;\n");
  });
});
