import { describe, it, expect } from "vitest";
import {
  getAvailableGalleries,
  getGallerySummary,
  getFilteredModels,
  getFiltered3DPoints,
  getFilteredTasks,
  ALL_GALLERIES_SOURCE
} from "../lib/identitiesService";

describe("Identities Local PC Service", () => {
  it("provides available galleries from G:\\Galleries", () => {
    const galleries = getAvailableGalleries();
    expect(galleries.length).toBe(4);

    const allSource = galleries[0];
    expect(allSource.id).toBe("all");
    expect(allSource.drive).toBe("G:");
    expect(allSource.summary.total_models).toBeGreaterThan(50000);
    expect(allSource.summary.total_face_crops).toBeGreaterThan(500000);

    const celebGallery = galleries.find((g) => g.id === "g_celebrities");
    expect(celebGallery).toBeDefined();
    expect(celebGallery?.drive).toBe("G:");
    expect(celebGallery?.summary.total_models).toBeGreaterThan(10000);

    const peopleGallery = galleries.find((g) => g.id === "g_people");
    expect(peopleGallery).toBeDefined();
    expect(peopleGallery?.summary.total_models).toBeGreaterThan(40000);

    const perfGallery = galleries.find((g) => g.id === "g_performers");
    expect(perfGallery).toBeDefined();
    expect(perfGallery?.summary.total_models).toBeGreaterThan(1000);
  });

  it("retrieves gallery summaries accurately", () => {
    const allSummary = getGallerySummary("all");
    expect(allSummary.total_models).toBeGreaterThan(50000);
    expect(allSummary.total_face_crops).toBeGreaterThan(500000);

    const celebSummary = getGallerySummary("g_celebrities");
    expect(celebSummary.total_models).toBeGreaterThan(10000);
  });

  it("filters models by gallery, status, and search query", () => {
    const allModels = getFilteredModels("all");
    expect(allModels.length).toBeGreaterThan(0);

    const celebModels = getFilteredModels("g_celebrities");
    expect(celebModels.length).toBeGreaterThan(0);
    expect(celebModels.every((m) => m.gallery_id === "g_celebrities")).toBe(true);

    const first = celebModels[0];
    const searchResults = getFilteredModels("g_celebrities", "all", first.name.slice(0, 4));
    expect(searchResults.some((m) => m.name === first.name)).toBe(true);
  });

  it("provides 3D PCA projection points with valid coordinates", () => {
    const points = getFiltered3DPoints("all");
    expect(points.length).toBeGreaterThan(0);

    const first = points[0];
    expect(typeof first.x).toBe("number");
    expect(typeof first.y).toBe("number");
    expect(typeof first.z).toBe("number");
    expect(typeof first.quality_score).toBe("number");
    expect(typeof first.feature_norm).toBe("number");
    expect(first.model_name).toBeTruthy();
  });

  it("retrieves real task telemetry logs", () => {
    const tasks = getFilteredTasks("all");
    expect(tasks.length).toBeGreaterThan(0);
  });
});
