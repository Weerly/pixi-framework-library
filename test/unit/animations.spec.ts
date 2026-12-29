import {beforeEach, describe, expect, it, vi} from 'vitest';
import {Application, Renderer, Ticker} from 'pixi.js';
import {FadeInBlackAnimationBuilder} from '../../src/helpers/animations.ts';

vi.mock('../../src/boot/index.ts', () => ({
    application: vi.fn(() => undefined),
}));

type TickFn = (delta: Ticker) => void;

/** Мінімальний PIXI.Application: тікер запам'ятовує колбеки, щоб тест міг «прокручувати» кадри вручну. */
const createFakeApp = (systemFPS = 60) => {
    const ticks: TickFn[] = [];
    const ticker = {
        FPS: systemFPS,
        maxFPS: 0,
        minFPS: 0,
        add: vi.fn((fn: TickFn) => {
            ticks.push(fn);
        }),
    };
    const stage = {addChild: vi.fn()};
    const app = {ticker, stage} as unknown as Application<Renderer>;
    return {app, ticker, stage, ticks};
};

/** Кадр тікера з заданим deltaTime; stop фіксує зупинку анімації. */
const createDelta = (deltaTime: number) => ({
    deltaTime,
    maxFPS: 0,
    minFPS: 0,
    stop: vi.fn(),
}) as unknown as Ticker & { stop: ReturnType<typeof vi.fn> };

describe('FadeInBlackAnimationBuilder', () => {
    let fake: ReturnType<typeof createFakeApp>;
    let builder: FadeInBlackAnimationBuilder;

    beforeEach(() => {
        fake = createFakeApp();
        builder = new FadeInBlackAnimationBuilder(fake.app);
    });

    describe('runAnimation', () => {
        it('adds one callback to the app ticker', () => {
            builder.runAnimation(10, vi.fn());

            expect(fake.ticker.add).toHaveBeenCalledOnce();
        });

        it('does not finish while the elapsed time is within the limit', () => {
            const callback = vi.fn();
            builder.runAnimation(10, callback);
            const delta = createDelta(5);

            fake.ticks[0](delta);
            fake.ticks[0](delta);

            expect(callback).not.toHaveBeenCalled();
            expect(delta.stop).not.toHaveBeenCalled();
        });

        it('restores the FPS limits on the first frame past the limit, then stops and calls back on the next one', () => {
            const callback = vi.fn();
            builder.runFpsAnimation(60, callback);
            const tick = fake.ticks[0];

            const overLimit = createDelta(61);
            tick(overLimit);
            expect(overLimit.maxFPS).toBe(60);
            expect(overLimit.minFPS).toBe(60);
            expect(overLimit.stop).not.toHaveBeenCalled();
            expect(callback).not.toHaveBeenCalled();

            const next = createDelta(1);
            tick(next);
            expect(next.stop).toHaveBeenCalledOnce();
            expect(callback).toHaveBeenCalledOnce();
        });

        it.fails('#4: adds a single fade overlay instead of a new Graphics every frame', () => {
            builder.runAnimation(100, vi.fn());
            const delta = createDelta(1);

            fake.ticks[0](delta);
            fake.ticks[0](delta);
            fake.ticks[0](delta);

            expect(fake.stage.addChild).toHaveBeenCalledOnce();
        });
    });

    describe('runFpsAnimation', () => {
        it('caps the ticker at the requested FPS', () => {
            builder.runFpsAnimation(30, vi.fn());

            expect(fake.ticker.maxFPS).toBe(30);
        });

        it('falls back to the current ticker FPS when fps is not given', () => {
            fake = createFakeApp(50);
            builder = new FadeInBlackAnimationBuilder(fake.app);

            builder.runFpsAnimation(0, vi.fn());

            expect(fake.ticker.maxFPS).toBe(50);
        });
    });
});
