export type ProjectEvent = {
  type: "progress" | "delivery" | "stock" | "assignment" | "leave" | "expense";
  organizationId: string;
  projectId: string;
};

// Contract only: monitoring rules arrive in Phase 5, so events are ignored for now.
export async function onProjectEvent(_event: ProjectEvent): Promise<void> {}
