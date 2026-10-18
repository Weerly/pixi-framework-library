import { FadeInBlackAnimationBuilder } from "..//mnt/data/pixi_extracted/helpers/animations";

describe("FadeInBlackAnimationBuilder", () => {
  it("should return fade animation config", () => {
    const builder = new FadeInBlackAnimationBuilder();
    const config = builder.build();
    expect(config).toHaveProperty("type");
  });
});
