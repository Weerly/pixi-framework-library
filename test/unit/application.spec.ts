import {beforeEach, describe, expect, it, vi} from 'vitest';
import {Application} from 'pixi.js';

vi.mock('pixi.js', async () => {
    const actual = await vi.importActual<typeof import('pixi.js')>('pixi.js');
    return {
        ...actual,
        Application: vi.fn().mockImplementation(() => ({
            init: vi.fn(() => Promise.resolve()),
            canvas: {id: ''},
        })),
    };
});

/**
 * application.ts тримає поточний PIXI.Application у змінній модуля і створює перший екземпляр
 * під час імпорту, тому кожен тест імпортує модуль заново.
 */
const loadModule = async () => {
    vi.resetModules();
    return import('../../src/core/Application/application.ts');
};

describe('application()', () => {
    beforeEach(() => {
        vi.mocked(Application).mockClear();
    });

    it('returns an Application created when the module is loaded, before initApplication', async () => {
        const {application} = await loadModule();

        expect(Application).toHaveBeenCalledOnce();
        expect(application()).toBe(vi.mocked(Application).mock.results[0].value);
    });

    it('returns the same instance on repeated calls', async () => {
        const {application} = await loadModule();

        expect(application()).toBe(application());
    });
});

describe('initApplication()', () => {
    beforeEach(() => {
        vi.mocked(Application).mockClear();
    });

    it('creates a new Application and initializes it with the config', async () => {
        const {initApplication} = await loadModule();
        const config = {width: 800, height: 600};

        const app = await initApplication(config);

        expect(app.init).toHaveBeenCalledWith(config);
    });

    it('sets the canvas id to "canvas"', async () => {
        const {initApplication} = await loadModule();

        const app = await initApplication({});

        expect(app.canvas.id).toBe('canvas');
    });

    it('replaces the instance returned by application()', async () => {
        const {initApplication, application} = await loadModule();
        const initial = application();

        const first = await initApplication({});
        expect(application()).toBe(first);
        expect(first).not.toBe(initial);

        const second = await initApplication({});
        expect(application()).toBe(second);
        expect(second).not.toBe(first);
    });

    it('waits for Application.init before resolving', async () => {
        const {initApplication} = await loadModule();
        let resolveInit!: () => void;
        vi.mocked(Application).mockImplementationOnce(() => ({
            init: vi.fn(() => new Promise<void>(resolve => {
                resolveInit = resolve;
            })),
            canvas: {id: ''},
        }) as unknown as Application);

        let resolved = false;
        const pending = initApplication({}).then(() => {
            resolved = true;
        });
        await Promise.resolve();
        expect(resolved).toBe(false);

        resolveInit();
        await pending;
        expect(resolved).toBe(true);
    });
});
