import {afterEach, describe, expect, it, vi} from 'vitest';
import {ContainerManager} from '../../src/helpers/reflections.ts';

/**
 * ContainerManager — статичний фасад над одним Inversify-контейнером на весь застосунок.
 * Контейнер спільний для всіх тестів файлу, тому кожен тест використовує власний токен
 * і знімає реєстрацію в afterEach.
 */
describe('ContainerManager', () => {
    const tokens: string[] = [];
    const token = (name: string): string => {
        tokens.push(name);
        return name;
    };

    afterEach(async () => {
        while (tokens.length) {
            const t = tokens.pop()!;
            if (ContainerManager.container.isBound(t)) {
                await ContainerManager.unregister(t);
            }
        }
    });

    it('resolves an instance of the class registered under the token', () => {
        class TestService {}
        const id = token('CM_TestService');

        ContainerManager.register(id, TestService);

        expect(ContainerManager.resolve(id)).toBeInstanceOf(TestService);
    });

    it('creates a new instance on every resolve (transient scope, known-issues #9)', () => {
        class TransientService {}
        const id = token('CM_TransientService');

        ContainerManager.register(id, TransientService);

        expect(ContainerManager.resolve(id)).not.toBe(ContainerManager.resolve(id));
    });

    it('returns undefined for a token that is not registered', () => {
        expect(ContainerManager.resolve('CM_NotRegistered')).toBeUndefined();
    });

    it('stops resolving a token after unregister', async () => {
        class RemovedService {}
        const id = token('CM_RemovedService');
        ContainerManager.register(id, RemovedService);

        await ContainerManager.unregister(id);

        expect(ContainerManager.resolve(id)).toBeUndefined();
    });

    it('resolves a factory binding to the value the factory returns', () => {
        const value = {name: 'from-factory'};
        const factory = vi.fn(() => value);
        const id = token('CM_Factory');

        ContainerManager.factory(id, factory);

        expect(ContainerManager.resolve(id)).toBe(value);
        expect(factory).toHaveBeenCalled();
    });

    it('exposes the underlying Inversify container', () => {
        class ExposedService {}
        const id = token('CM_ExposedService');

        ContainerManager.register(id, ExposedService);

        expect(ContainerManager.container.isBound(id)).toBe(true);
    });
});
