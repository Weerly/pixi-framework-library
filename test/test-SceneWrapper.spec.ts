import { SceneWrapper } from "..//mnt/data/pixi_extracted/boot/scene-loader";

describe("SceneWrapper", () => {
  it("should construct with valid scene content", () => {
    const content = { sceneId: "main", create: () => {} };
    const wrapper = new SceneWrapper(content);
    expect(wrapper.getSceneContent()).toEqual(content);
  });
});
