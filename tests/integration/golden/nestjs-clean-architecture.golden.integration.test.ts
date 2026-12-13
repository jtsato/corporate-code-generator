import { describeGoldenTree } from "../../support/GoldenGeneration.js";

describeGoldenTree({
  tree: "nestjs-clean-architecture",
  modelPath: "examples/nestjs-wallet-service/model.yaml",
  profileId: "nestjs-clean-architecture",
});
