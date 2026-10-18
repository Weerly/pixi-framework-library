import { ModuleWrapper } from "..//mnt/data/pixi_extracted/boot/gameLoader";
class DummyModule {
  static gameModuleContent = {
    appConfiguration: {},
    providers: [],
    sceneMapper: {},
    startScene: "TestScene"
  };
}

describe("ModuleWrapper", () => {
  it("should retrieve module properties", () => {
    const wrapper = new ModuleWrapper(DummyModule);
    expect(wrapper.ModuleProperties).toEqual(DummyModule.gameModuleContent);
  });
});
