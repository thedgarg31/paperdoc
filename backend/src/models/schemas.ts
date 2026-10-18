import mongoose, { Schema } from "mongoose";

const teacherRunSchema = new Schema(
  {
    runId: { type: String, required: true, unique: true },
    config: Schema.Types.Mixed,
    artifactPath: String,
    testMetrics: Schema.Types.Mixed,
    history: Schema.Types.Mixed,
    status: { type: String, default: "completed" },
  },
  { timestamps: true }
);

const rulebookSchema = new Schema(
  {
    name: String,
    rulebook: Schema.Types.Mixed,
    source: String,
    metrics: Schema.Types.Mixed,
  },
  { timestamps: true }
);

const evolutionRunSchema = new Schema(
  {
    runId: { type: String, required: true, unique: true },
    config: Schema.Types.Mixed,
    pareto: Schema.Types.Mixed,
    history: Schema.Types.Mixed,
    artifactPath: String,
    status: { type: String, default: "completed" },
  },
  { timestamps: true }
);

const datasetSchema = new Schema(
  {
    name: String,
    path: String,
    splitDir: String,
    validation: Schema.Types.Mixed,
    seed: Number,
  },
  { timestamps: true }
);

export const TeacherRun = mongoose.model("TeacherRun", teacherRunSchema);
export const Rulebook = mongoose.model("Rulebook", rulebookSchema);
export const EvolutionRun = mongoose.model("EvolutionRun", evolutionRunSchema);
export const DatasetMeta = mongoose.model("DatasetMeta", datasetSchema);
