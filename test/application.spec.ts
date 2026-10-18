import {initApplication, application} from '../src';
import {Application} from 'pixi.js';
import {vi} from 'vitest';

vi.mock('pixi.js', async() => {
    const originalModule = await vi.importActual('pixi.js');
    return {
        ...originalModule,
        Application: vi.fn().mockImplementation(() => ({
            init: vi.fn(),
            canvas: { id: '' },
        })),
    };
});

describe('initApplication', () => {
    it('initializes application with provided configuration', async () => {
        const config = { width: 800, height: 600 };
        const app = await initApplication(config);

        expect(Application).toHaveBeenCalled();
        expect(app.init).toHaveBeenCalledWith(config);
        expect(app.canvas.id).toBe('canvas');
    });

    it('returns a new application instance', async () => {
        const app1 = await initApplication({});
        const app2 = await initApplication({});

        expect(app1).not.toBe(app2);
    });
});

describe('application', () => {
    it('retrieves the current application instance', () => {
        const app = application();

        expect(app).toBeDefined();
        expect(Application).toHaveBeenCalledTimes(1);
    });
});