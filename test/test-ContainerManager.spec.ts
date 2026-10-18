import { ContainerManager } from "../src/helpers/reflections";

describe("ContainerManager", () => {
  it("should register and retrieve containers", () => {
    const instance = new ContainerManager();
    ContainerManager.register<{id: number}>("test", ([]) => { id: 1 });
    expect(instance.get("test")).toEqual({ id: 1 });
  });
});
