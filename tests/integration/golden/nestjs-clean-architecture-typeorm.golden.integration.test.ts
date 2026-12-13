import { describeGoldenTree } from "../../support/GoldenGeneration.js";

describeGoldenTree({
  tree: "nestjs-clean-architecture-typeorm",
  modelPath: "examples/nestjs-wallet-service/model.yaml",
  profileId: "nestjs-clean-architecture",
  options: [["persistence", "typeorm"]],
});
