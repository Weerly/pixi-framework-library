import { GameMediator } from "../src/boot/state-mediator";

describe("GameMediator", () => {
  it("should manage state transitions", () => {
    const mediator = new GameMediator();
    mediator.setState("menu");
    expect(mediator.getState()).toBe("menu");
  });
});
