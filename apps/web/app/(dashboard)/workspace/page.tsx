"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@shipflow/ui";
import { useTRPC } from "../../../lib/trpc-react";
import { useWorkspace } from "../../../lib/workspace-context";

type Role = "ADMIN" | "MEMBER" | "APPROVER";

const ROLES: Role[] = ["ADMIN", "MEMBER", "APPROVER"];

const roleColors: Record<Role, string> = {
  ADMIN: "bg-violet-500/10 text-violet-400 border border-violet-500/20",
  APPROVER: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  MEMBER: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
};

const avatarGradients: Record<Role, string> = {
  ADMIN: "from-primary to-teal-400",
  APPROVER: "from-amber-500 to-orange-500",
  MEMBER: "from-cyan-500 to-blue-500",
};

function getInitials(name: string | null | undefined, email: string): string {
  const source = name?.trim() || email;
  return source
    .split(/[\s@.]+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function WorkspaceSettingsPage() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const router = useRouter();
  const { activeWorkspaceId, activeWorkspace, workspaces, setActiveWorkspaceId } =
    useWorkspace();
  const isAdmin = activeWorkspace?.role === "ADMIN";
  const enabled = !!activeWorkspaceId;

  const [workspaceName, setWorkspaceName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("MEMBER");
  const [deleteConfirm, setDeleteConfirm] = useState("");

  const {
    data: workspace,
    isLoading: workspaceLoading,
    isError: workspaceError,
  } = useQuery(
    trpc.workspace.getById.queryOptions(
      { workspaceId: activeWorkspaceId! },
      { enabled }
    )
  );

  useEffect(() => {
    if (workspace?.name) setWorkspaceName(workspace.name);
  }, [workspace?.name]);

  const {
    data: members,
    isLoading: membersLoading,
    isError: membersError,
  } = useQuery(
    trpc.workspace.listMembers.queryOptions(
      { workspaceId: activeWorkspaceId! },
      { enabled }
    )
  );

  function invalidateMembers() {
    qc.invalidateQueries({ queryKey: trpc.workspace.listMembers.queryKey() });
  }

  const updateWorkspace = useMutation(
    trpc.workspace.update.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: trpc.workspace.getById.queryKey() });
        qc.invalidateQueries({ queryKey: trpc.workspace.list.queryKey() });
      },
    })
  );

  const invite = useMutation(
    trpc.workspace.invite.mutationOptions({
      onSuccess: () => {
        setInviteEmail("");
        setInviteRole("MEMBER");
        invalidateMembers();
      },
    })
  );

  const updateMemberRole = useMutation(
    trpc.workspace.updateMemberRole.mutationOptions({
      onSuccess: invalidateMembers,
    })
  );

  const removeMember = useMutation(
    trpc.workspace.removeMember.mutationOptions({
      onSuccess: invalidateMembers,
    })
  );

  const deleteWorkspace = useMutation(
    trpc.workspace.delete.mutationOptions({
      onSuccess: () => {
        // Move off the deleted workspace before the list refetches, otherwise
        // every page keeps querying an id that no longer exists.
        const next = workspaces.find((w) => w.id !== activeWorkspaceId);
        if (next) setActiveWorkspaceId(next.id);
        qc.invalidateQueries();
        setDeleteConfirm("");
        router.push("/dashboard");
      },
    })
  );

  const deleteNameMatches =
    !!workspace?.name && deleteConfirm.trim() === workspace.name;

  function handleSaveName() {
    if (!activeWorkspaceId || !workspaceName.trim()) return;
    updateWorkspace.mutate({
      workspaceId: activeWorkspaceId,
      name: workspaceName.trim(),
    });
  }

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId || !inviteEmail.trim() || invite.isPending) return;
    invite.mutate({
      workspaceId: activeWorkspaceId,
      email: inviteEmail.trim(),
      role: inviteRole,
    });
  }

  // ── No workspace selected ───────────────────────────────────────────────
  if (!activeWorkspaceId) {
    return (
      <div className="mx-auto max-w-4xl space-y-8">
        <PageHeader />
        <Card className="border border-border bg-card">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              Select a workspace to manage its settings.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader />

      {/* Workspace Name */}
      <Card className="border border-border bg-card">
        <CardHeader>
          <CardTitle className="font-display">General</CardTitle>
          <CardDescription>Update your workspace name and details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {workspaceLoading ? (
            <div className="h-10 w-full max-w-sm animate-pulse rounded-lg bg-muted" />
          ) : workspaceError ? (
            <p className="text-sm text-destructive">
              Failed to load workspace details.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="workspace-name">Workspace Name</Label>
                <Input
                  id="workspace-name"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="max-w-sm"
                  disabled={!isAdmin || updateWorkspace.isPending}
                />
              </div>
              {isAdmin ? (
                <div className="flex items-center gap-3">
                  <Button
                    className="bg-brand-gradient text-primary-foreground transition-all hover:opacity-90"
                    onClick={handleSaveName}
                    disabled={
                      updateWorkspace.isPending ||
                      !workspaceName.trim() ||
                      workspaceName.trim() === workspace?.name
                    }
                  >
                    {updateWorkspace.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                  {updateWorkspace.isSuccess && (
                    <span className="text-sm text-emerald-500">Saved</span>
                  )}
                  {updateWorkspace.isError && (
                    <span className="text-sm text-destructive">
                      {updateWorkspace.error.message}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Only workspace admins can change these settings.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Invite Members (ADMIN only) */}
      {isAdmin && (
        <Card className="border border-border bg-card">
          <CardHeader>
            <CardTitle className="font-display">Invite Members</CardTitle>
            <CardDescription>
              Add team members to collaborate on features
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <Input
                  placeholder="email@example.com"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  disabled={invite.isPending}
                />
              </div>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as Role)}
                className="rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground transition-colors hover:border-primary/30 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                aria-label="Select role"
                disabled={invite.isPending}
              >
                <option value="ADMIN">Admin</option>
                <option value="MEMBER">Member</option>
                <option value="APPROVER">Approver</option>
              </select>
              <Button
                type="submit"
                className="bg-brand-gradient text-primary-foreground transition-all hover:opacity-90"
                disabled={invite.isPending || !inviteEmail.trim()}
              >
                {invite.isPending ? "Sending..." : "Send Invite"}
              </Button>
            </form>
            {invite.isError && (
              <p className="mt-3 text-sm text-destructive">{invite.error.message}</p>
            )}
            {invite.isSuccess && (
              <p className="mt-3 text-sm text-emerald-500">Invitation sent.</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Members List */}
      <Card className="border border-border bg-card">
        <CardHeader>
          <CardTitle className="font-display">Team Members</CardTitle>
          <CardDescription>
            {members ? `${members.length} members in this workspace` : "Workspace members"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {membersLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 py-2">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-48 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : membersError ? (
            <p className="text-sm text-destructive">Failed to load members.</p>
          ) : !members || members.length === 0 ? (
            <p className="text-sm text-muted-foreground">No members yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {members.map((member) => {
                const role = member.role as Role;
                const name = member.user.name || member.user.email;
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-xs font-semibold text-white ${avatarGradients[role]}`}
                      >
                        {getInitials(member.user.name, member.user.email)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          {member.user.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {isAdmin ? (
                        <select
                          value={role}
                          onChange={(e) =>
                            updateMemberRole.mutate({
                              workspaceId: activeWorkspaceId,
                              memberId: member.id,
                              role: e.target.value as Role,
                            })
                          }
                          disabled={updateMemberRole.isPending}
                          aria-label={`Role for ${name}`}
                          className="rounded-lg border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/30 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r.charAt(0) + r.slice(1).toLowerCase()}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${roleColors[role]}`}
                        >
                          {role.toLowerCase()}
                        </span>
                      )}
                      {isAdmin && (
                        <Button
                          variant="outline"
                          className="h-8 text-xs text-destructive hover:bg-destructive/10 border-destructive/30"
                          onClick={() =>
                            removeMember.mutate({
                              workspaceId: activeWorkspaceId,
                              memberId: member.id,
                            })
                          }
                          disabled={removeMember.isPending}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {(updateMemberRole.isError || removeMember.isError) && (
            <p className="mt-3 text-sm text-destructive">
              {updateMemberRole.error?.message || removeMember.error?.message}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Projects — name, description, review guidelines, archive, delete */}
      <ProjectsCard
        workspaceId={activeWorkspaceId}
        canEdit={activeWorkspace?.role === "ADMIN" || activeWorkspace?.role === "MEMBER"}
      />

      {/* Danger Zone — delete workspace (ADMIN only) */}
      {isAdmin && (
        <Card className="border border-destructive/30 bg-card">
          <CardHeader>
            <CardTitle className="font-display text-destructive">
              Danger Zone
            </CardTitle>
            <CardDescription>
              Deleting a workspace is permanent and cannot be undone.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
              <p className="text-sm font-medium text-foreground">
                This will permanently delete{" "}
                <span className="font-semibold">
                  {workspace?.name ?? "this workspace"}
                </span>{" "}
                and everything in it:
              </p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-muted-foreground">
                <li>
                  {workspace?._count.projects ?? 0} project
                  {workspace?._count.projects === 1 ? "" : "s"}, with their
                  feature requests, PRDs and tasks
                </li>
                <li>
                  Connected repositories, pull requests and AI review history
                </li>
                <li>
                  {workspace?._count.members ?? 0} membership
                  {workspace?._count.members === 1 ? "" : "s"}, pending
                  invitations, activity and notifications
                </li>
                <li>Billing subscription and usage records for this workspace</li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label htmlFor="delete-confirm">
                Type{" "}
                <span className="font-semibold text-foreground">
                  {workspace?.name}
                </span>{" "}
                to confirm
              </Label>
              <Input
                id="delete-confirm"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder={workspace?.name ?? ""}
                autoComplete="off"
                className="max-w-sm"
                disabled={deleteWorkspace.isPending}
              />
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/10"
                disabled={!deleteNameMatches || deleteWorkspace.isPending}
                onClick={() => {
                  if (!activeWorkspaceId || !deleteNameMatches) return;
                  deleteWorkspace.mutate({ workspaceId: activeWorkspaceId });
                }}
              >
                {deleteWorkspace.isPending
                  ? "Deleting…"
                  : "Delete this workspace"}
              </Button>
              {workspaces.length === 1 && (
                <span className="text-xs text-muted-foreground">
                  This is your only workspace — you&apos;ll be asked to create a
                  new one.
                </span>
              )}
            </div>

            {deleteWorkspace.isError && (
              <p className="text-sm text-destructive">
                {deleteWorkspace.error.message}
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PageHeader() {
  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
        Workspace Settings
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Manage your workspace settings, projects, and team members
      </p>
    </div>
  );
}

/* ─── Projects ──────────────────────────────────────────── */

const GUIDELINES_MAX = 4000;

interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  reviewGuidelines: string | null;
  archived: boolean;
  _count: { featureRequests: number; repositories: number };
}

interface ProjectDraft {
  name: string;
  description: string;
  reviewGuidelines: string;
  archived: boolean;
}

function toDraft(project: ProjectRow): ProjectDraft {
  return {
    name: project.name,
    description: project.description ?? "",
    reviewGuidelines: project.reviewGuidelines ?? "",
    archived: project.archived,
  };
}

/**
 * Project management: rename, describe, archive, delete, and set the review
 * guidelines that the AI code reviewer applies to this project's pull requests.
 */
function ProjectsCard({
  workspaceId,
  canEdit,
}: {
  workspaceId: string;
  canEdit: boolean;
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectDraft | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newProject, setNewProject] = useState({ name: "", description: "" });

  const { data: projects, isLoading, isError } = useQuery(
    trpc.project.list.queryOptions({ workspaceId, includeArchived: true })
  );

  function invalidateProjects() {
    qc.invalidateQueries({ queryKey: trpc.project.list.queryKey() });
  }

  const createProject = useMutation(
    trpc.project.create.mutationOptions({
      onSuccess: () => {
        invalidateProjects();
        setNewProject({ name: "", description: "" });
        setShowNew(false);
      },
    })
  );

  const updateProject = useMutation(
    trpc.project.update.mutationOptions({
      onSuccess: () => {
        invalidateProjects();
        setEditingId(null);
        setDraft(null);
      },
    })
  );

  const deleteProject = useMutation(
    trpc.project.delete.mutationOptions({
      onSuccess: () => {
        invalidateProjects();
        setEditingId(null);
        setDraft(null);
      },
    })
  );

  const rows = (projects ?? []) as unknown as ProjectRow[];

  function startEdit(project: ProjectRow) {
    setEditingId(project.id);
    setDraft(toDraft(project));
  }

  function handleSave(project: ProjectRow) {
    if (!draft) return;
    updateProject.mutate({
      workspaceId,
      id: project.id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      // Empty clears the guidelines rather than storing a blank string.
      reviewGuidelines: draft.reviewGuidelines.trim() || null,
      archived: draft.archived,
    });
  }

  function handleDelete(project: ProjectRow) {
    const { featureRequests, repositories } = project._count;
    const warning =
      `Delete "${project.name}"?\n\n` +
      `This permanently removes ${featureRequests} feature request(s) with their PRDs and tasks, ` +
      `and ${repositories} connected repositor${repositories === 1 ? "y" : "ies"} with their pull requests and reviews.\n\n` +
      `This cannot be undone.`;
    if (!confirm(warning)) return;
    deleteProject.mutate({ workspaceId, id: project.id });
  }

  return (
    <Card className="border border-border bg-card">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="font-display">Projects</CardTitle>
            <CardDescription>
              Group feature requests and repositories, and set the standards the AI
              reviewer applies
            </CardDescription>
          </div>
          {canEdit && (
            <Button
              variant="outline"
              className="shrink-0"
              onClick={() => setShowNew((v) => !v)}
            >
              {showNew ? "Cancel" : "New project"}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showNew && canEdit && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newProject.name.trim() || createProject.isPending) return;
              createProject.mutate({
                workspaceId,
                name: newProject.name.trim(),
                description: newProject.description.trim() || undefined,
              });
            }}
            className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4"
          >
            <div className="space-y-2">
              <Label htmlFor="new-project-name">Name</Label>
              <Input
                id="new-project-name"
                value={newProject.name}
                onChange={(e) =>
                  setNewProject((p) => ({ ...p, name: e.target.value }))
                }
                maxLength={100}
                placeholder="Payments Service"
                disabled={createProject.isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-project-description">Description</Label>
              <Input
                id="new-project-description"
                value={newProject.description}
                onChange={(e) =>
                  setNewProject((p) => ({ ...p, description: e.target.value }))
                }
                maxLength={500}
                placeholder="Optional"
                disabled={createProject.isPending}
              />
            </div>
            <div className="flex items-center gap-3">
              <Button
                type="submit"
                className="bg-brand-gradient text-primary-foreground transition-all hover:opacity-90"
                disabled={createProject.isPending || !newProject.name.trim()}
              >
                {createProject.isPending ? "Creating..." : "Create project"}
              </Button>
              {createProject.isError && (
                <span className="text-sm text-destructive">
                  {createProject.error.message}
                </span>
              )}
            </div>
          </form>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">Failed to load projects.</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No projects yet. Create one to start submitting feature requests.
          </p>
        ) : (
          <div className="space-y-3">
            {rows.map((project) => {
              const isEditing = editingId === project.id;
              return (
                <div
                  key={project.id}
                  className="rounded-xl border border-border p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {project.name}
                        </p>
                        {project.archived && (
                          <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                            Archived
                          </span>
                        )}
                        {project.reviewGuidelines && (
                          <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                            Review guidelines set
                          </span>
                        )}
                      </div>
                      {project.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {project.description}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground/70">
                        {project._count.featureRequests} feature
                        {project._count.featureRequests === 1 ? "" : "s"} ·{" "}
                        {project._count.repositories} repositor
                        {project._count.repositories === 1 ? "y" : "ies"}
                      </p>
                    </div>
                    {canEdit && (
                      <Button
                        variant="outline"
                        className="h-8 shrink-0 text-xs"
                        onClick={() =>
                          isEditing ? setEditingId(null) : startEdit(project)
                        }
                      >
                        {isEditing ? "Close" : "Edit"}
                      </Button>
                    )}
                  </div>

                  {isEditing && draft && (
                    <div className="mt-4 space-y-4 border-t border-border pt-4">
                      <div className="space-y-2">
                        <Label htmlFor={`name-${project.id}`}>Name</Label>
                        <Input
                          id={`name-${project.id}`}
                          value={draft.name}
                          onChange={(e) =>
                            setDraft({ ...draft, name: e.target.value })
                          }
                          maxLength={100}
                          className="max-w-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`description-${project.id}`}>
                          Description
                        </Label>
                        <Input
                          id={`description-${project.id}`}
                          value={draft.description}
                          onChange={(e) =>
                            setDraft({ ...draft, description: e.target.value })
                          }
                          maxLength={500}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`guidelines-${project.id}`}>
                          AI review guidelines
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Applied to every AI code review in this project. The
                          reviewer treats violations with the severity your wording
                          implies, so &quot;must&quot; reads as blocking.
                        </p>
                        <textarea
                          id={`guidelines-${project.id}`}
                          value={draft.reviewGuidelines}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              reviewGuidelines: e.target.value.slice(
                                0,
                                GUIDELINES_MAX
                              ),
                            })
                          }
                          rows={8}
                          maxLength={GUIDELINES_MAX}
                          placeholder={
                            "All exported functions must have JSDoc with @param and @returns.\nNever use `any` in TypeScript.\nEvery HTTP handler must validate its input before use."
                          }
                          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        />
                        <p className="text-xs text-muted-foreground">
                          {draft.reviewGuidelines.length}/{GUIDELINES_MAX}{" "}
                          characters
                        </p>
                      </div>

                      <label className="flex items-center gap-2 text-sm text-foreground">
                        <input
                          type="checkbox"
                          checked={draft.archived}
                          onChange={(e) =>
                            setDraft({ ...draft, archived: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                        Archived — hidden from project pickers
                      </label>

                      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                        <Button
                          className="bg-brand-gradient text-primary-foreground transition-all hover:opacity-90"
                          onClick={() => handleSave(project)}
                          disabled={
                            updateProject.isPending ||
                            !draft.name.trim() ||
                            JSON.stringify(draft) ===
                              JSON.stringify(toDraft(project))
                          }
                        >
                          {updateProject.isPending ? "Saving..." : "Save changes"}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditingId(null);
                            setDraft(null);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="outline"
                          className="border-destructive/30 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(project)}
                          disabled={deleteProject.isPending}
                        >
                          {deleteProject.isPending ? "Deleting..." : "Delete project"}
                        </Button>
                        {updateProject.isError && (
                          <span className="text-sm text-destructive">
                            {updateProject.error.message}
                          </span>
                        )}
                        {deleteProject.isError && (
                          <span className="text-sm text-destructive">
                            {deleteProject.error.message}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
