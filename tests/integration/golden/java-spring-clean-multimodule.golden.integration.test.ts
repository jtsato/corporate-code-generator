import { describeGoldenTree } from "../../support/GoldenGeneration.js";

describeGoldenTree({
  tree: "java-spring-clean-multimodule",
  modelPath: "examples/wallet-service/model.yaml",
  profileId: "java-spring-clean-multimodule",
});
