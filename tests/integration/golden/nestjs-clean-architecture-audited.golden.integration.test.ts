import { describeGoldenTree } from "../../support/GoldenGeneration.js";

describeGoldenTree({
  tree: "nestjs-clean-architecture-audited",
  modelPath: "examples/nestjs-audited-wallet-service/model.yaml",
  profileId: "nestjs-clean-architecture",
});
