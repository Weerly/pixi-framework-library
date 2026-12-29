import {describe, expect, it, Mock, vi} from 'vitest';
import {Runner} from '@pixi/runner';
import {GameMediator, GetGameNavigatorMediator} from '../../src/boot/state-mediator.ts';

/**
 * Створює медіатор на власному Runner, щоб не торкатися глобального GetGameNavigatorMediator.
 */
const createMediator = (eventName = 'sceneNavigation') => new GameMediator({update: new Runner(eventName)});

/**
 * Runner.emit завжди передає слухачу 8 аргументів (решта — undefined), тому перевіряємо лише перший.
 */
const firstArg = (spy: Mock): unknown => spy.mock.calls[0][0];

describe('GameMediator', () => {
    it('passes the data from update() to the registered listener', () => {
        const mediator = createMediator();
        const listener = {sceneNavigation: vi.fn()};

        mediator.register(listener);
        mediator.update('MenuScene');

        expect(listener.sceneNavigation).toHaveBeenCalledOnce();
        expect(firstArg(listener.sceneNavigation)).toBe('MenuScene');
    });

    it('notifies all listeners in registration order', () => {
        const mediator = createMediator();
        const calls: string[] = [];
        mediator.register({sceneNavigation: () => calls.push('first')});
        mediator.register({sceneNavigation: () => calls.push('second')});

        mediator.update('AnyScene');

        expect(calls).toEqual(['first', 'second']);
    });

    it('calls the listener method named after the runner event', () => {
        const mediator = createMediator('customEvent');
        const listener = {customEvent: vi.fn()};

        mediator.register(listener);
        mediator.update(42);

        expect(firstArg(listener.customEvent)).toBe(42);
    });

    it('does not call listeners when update() was not called', () => {
        const mediator = createMediator();
        const listener = {sceneNavigation: vi.fn()};

        mediator.register(listener);

        expect(listener.sceneNavigation).not.toHaveBeenCalled();
    });
});

describe('GetGameNavigatorMediator', () => {
    it('is a GameMediator that emits the "sceneNavigation" event', () => {
        const listener = {sceneNavigation: vi.fn()};
        GetGameNavigatorMediator.register(listener);

        try {
            GetGameNavigatorMediator.update('StartScene');
            expect(GetGameNavigatorMediator).toBeInstanceOf(GameMediator);
            expect(firstArg(listener.sceneNavigation)).toBe('StartScene');
        } finally {
            GetGameNavigatorMediator.runner.update.remove(listener);
        }
    });
});
