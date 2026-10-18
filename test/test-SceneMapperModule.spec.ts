import { SceneMapperModule } from "..//mnt/data/pixi_extracted/boot/scene-mapper";

describe("SceneMapperModule", () => {
  it("should map scenes correctly", () => {
    const config = {
      scenes: [{ sceneId: "intro", create: () => {} }]
    };
    const mapper = new SceneMapperModule(config);
    expect(mapper.getSceneById("intro")).toBeDefined();
  });
});
