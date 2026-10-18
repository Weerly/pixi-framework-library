import { AnimationBuilder } from "..//mnt/data/pixi_extracted/helpers/animations";

describe("AnimationBuilder", () => {
  it("should return animation config", () => {
    const builder = new AnimationBuilder();
    const config = builder.build();
    expect(config).toBeDefined();
  });
});
