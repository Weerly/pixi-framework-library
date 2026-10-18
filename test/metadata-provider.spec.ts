import { MetadataProvider } from "../src/helpers/metadata-provider.ts";
import {GameModuleContent} from "../src/types/decorators";
import {vi} from "vitest";

vi.mock('../src/helpers/metadata-provider.ts', () => ({
  MetadataProvider: {
    setSceneContent: vi.fn(),
    setGameModuleContent: vi.fn()
  }
}));
describe("MetadataProvider-setGameModuleContent", () => {
  it("should set setGameModuleContent", () => {
    class DummyClass {}
    const content = { startScene: "bar" } as GameModuleContent;
    MetadataProvider.setGameModuleContent(DummyClass, content);
    expect(MetadataProvider.setGameModuleContent).toHaveBeenCalledWith(DummyClass, content);
  });
});
