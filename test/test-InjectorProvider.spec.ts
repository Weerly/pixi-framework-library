import { InjectorProvider } from '../src/boot/injector.ts';
import { ContainerManager } from '../src/helpers/reflections.ts';
import { Provider } from '../src/types/di.ts';
import { Token } from '../src/types/general.ts';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/helpers/reflections.ts', () => ({
  ContainerManager: {
    register: vi.fn(),
    resolve: vi.fn(),
  },
}));

describe('InjectorProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('setProviders', () => {
    it('registers provided providers', () => {
      const providers: Provider[] = [
        class TestService {},
        class AnotherService {},
      ];

      InjectorProvider.setProviders(providers);

      expect(ContainerManager.register).toHaveBeenCalledTimes(providers.length);
      providers.forEach(provider => {
        expect(ContainerManager.register).toHaveBeenCalledWith(provider.name, provider);
      });
    });

    it('does nothing if no providers are passed', () => {
      InjectorProvider.setProviders([]);

      expect(ContainerManager.register).not.toHaveBeenCalled();
    });
  });

  describe('getProvider', () => {
    it('resolves provider using ContainerManager', () => {
      const token: Token = 'TestService';
      const resolvedValue = { some: 'value' };

      (ContainerManager.resolve as vi.Mock).mockReturnValue(resolvedValue);

      const result = InjectorProvider.getProvider(token);

      expect(ContainerManager.resolve).toHaveBeenCalledWith(token);
      expect(result).toBe(resolvedValue);
    });

    it('returns undefined if ContainerManager.resolve returns undefined', () => {
      const token: Token = 'NonExistingService';

      (ContainerManager.resolve as vi.Mock).mockReturnValue(undefined);

      const result = InjectorProvider.getProvider(token);

      expect(ContainerManager.resolve).toHaveBeenCalledWith(token);
      expect(result).toBeUndefined();
    });
  });
});

