export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "PaperDoc API",
    version: "1.0.0",
    description: "REST API for maternal health referral decision-support experiments.",
  },
  paths: {
    "/api/v1/health": { get: { summary: "Health check" } },
    "/api/v1/datasets/validate": { post: { summary: "Validate dataset CSV" } },
    "/api/v1/teacher/train": { post: { summary: "Train teacher neural network" } },
    "/api/v1/evolution/runs": { post: { summary: "Run NSGA-II optimization" } },
    "/api/v1/cards/export": { post: { summary: "Export printable PDF card" } },
  },
};
