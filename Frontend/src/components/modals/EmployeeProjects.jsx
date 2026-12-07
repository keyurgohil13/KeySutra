import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import ProfilePic from "../ProfilePic";
import { projectApi } from "../../services/api";
import { useAuth } from "../../Context/AuthContext";
import toast from "react-hot-toast";

const EmployeeProjects = () => {
  const { canCreateEditTask } = useAuth();
  const [selectedContributor, setSelectedContributor] = useState(null);
  const [pendingProjects, setPendingProjects] = useState([]);
  const [completedProjects, setCompletedProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const [pendingRes, completedRes] = await Promise.all([
        projectApi.getEmployeeProjects(),
        projectApi.getCompletedProjects(),
      ]);

      if (pendingRes.data.success) {
        setPendingProjects(pendingRes.data.projects || []);
      }
      if (completedRes.data.success) {
        setCompletedProjects(completedRes.data.projects || []);
      }
    } catch (error) {
      console.warn("Error fetching projects:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleSetProjectCompleted = async (id) => {
    try {
      const res = await projectApi.setCompleted(id);
      if (res.data.success) {
        toast.success("Project marked as completed!");
        fetchProjects();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update project status");
    }
  };

  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto flex flex-col gap-6">
      <div className="rounded-3xl bg-ks-surface border border-ks-border shadow-ks-sm texture-parchment texture-arch p-6">
        <h1 className="font-display text-3xl font-bold text-ks-heading tracking-tight">
          Project Architecture
        </h1>
        <p className="text-sm text-ks-body mt-1">
          Review active and archived initiatives with delivery timelines and assigned contributors.
        </p>
      </div>

      {/* Pending Projects Table */}
      <div className="bg-ks-surface shadow-ks-sm rounded-2xl border border-ks-border overflow-hidden">
        <div className="px-6 py-4 bg-ks-secondary/50 border-b border-ks-border flex justify-between items-center">
          <h2 className="font-display text-lg font-bold text-ks-heading">
            Active & Pending Projects
          </h2>
          <span className="text-xs bg-ks-surface text-ks-primary border border-ks-border font-bold px-3 py-1 rounded-full">
            {pendingProjects.length} Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-ks-secondary/35 text-ks-heading font-bold border-b border-ks-border uppercase tracking-wider text-[11px]">
                <th className="p-3.5">Project Title</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5">Created Date</th>
                <th className="p-3.5">Target Deadline</th>
                <th className="p-3.5">Contributors</th>
                {canCreateEditTask && <th className="p-3.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-ks-border">
              {pendingProjects.length > 0 ? (
                pendingProjects.map((project) => (
                  <tr key={project._id} className="hover:bg-ks-secondary/25 transition">
                    <td className="p-3.5 font-bold text-ks-heading max-w-[14rem] truncate">
                      {project.title}
                    </td>
                    <td className="p-3.5 text-ks-body max-w-[18rem] truncate">
                      {project.description}
                    </td>
                    <td className="p-3.5 text-ks-subtle">
                      {project.createdAt ? format(new Date(project.createdAt), "dd MMM yyyy") : "—"}
                    </td>
                    <td className="p-3.5 font-semibold text-ks-primary">
                      {project.deadline ? format(new Date(project.deadline), "dd MMM yyyy") : "—"}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center -space-x-2">
                        {project.contributors?.map((contributor) => (
                          <div
                            key={contributor._id}
                            className="cursor-pointer hover:scale-105 transition border-2 border-ks-surface rounded-full"
                            onClick={() => setSelectedContributor(contributor)}
                            title={`${contributor.name} (${contributor.role})`}
                          >
                            <ProfilePic name={contributor.name} size="w-7 h-7" textSize="text-xs" />
                          </div>
                        ))}
                      </div>
                    </td>
                    {canCreateEditTask && (
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleSetProjectCompleted(project._id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg shadow-ks-xs transition active:scale-95"
                          style={{
                            backgroundColor: "var(--ks-ai-accent)",
                            color: "#FFFFFF",
                          }}
                        >
                          Mark Complete
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="p-12 text-center text-ks-subtle texture-floral">
                    {loading ? "Loading projects..." : "No pending projects found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Completed Projects Table */}
      <div className="bg-ks-surface shadow-ks-sm rounded-2xl border border-ks-border overflow-hidden">
        <div className="px-6 py-4 bg-ks-secondary/50 border-b border-ks-border flex justify-between items-center">
          <h2 className="font-display text-lg font-bold text-ks-heading">
            Completed Projects Archive
          </h2>
          <span
            className="text-xs font-bold px-3 py-1 rounded-full border"
            style={{
              backgroundColor: "var(--ks-success-soft)",
              color: "var(--ks-success)",
              borderColor: "var(--ks-ai-border)",
            }}
          >
            {completedProjects.length} Completed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-ks-secondary/35 text-ks-heading font-bold border-b border-ks-border uppercase tracking-wider text-[11px]">
                <th className="p-3.5">Project Title</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5">Created Date</th>
                <th className="p-3.5">Completed At</th>
                <th className="p-3.5">Contributors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ks-border">
              {completedProjects.length > 0 ? (
                completedProjects.map((project) => (
                  <tr key={project._id} className="hover:bg-ks-secondary/25 transition">
                    <td className="p-3.5 font-bold text-ks-heading max-w-[14rem] truncate">
                      {project.title}
                    </td>
                    <td className="p-3.5 text-ks-body max-w-[18rem] truncate">
                      {project.description}
                    </td>
                    <td className="p-3.5 text-ks-subtle">
                      {project.createdAt ? format(new Date(project.createdAt), "dd MMM yyyy") : "—"}
                    </td>
                    <td className="p-3.5 font-semibold" style={{ color: "var(--ks-success)" }}>
                      {project.completedAt
                        ? format(new Date(project.completedAt), "dd MMM yyyy")
                        : "Completed"}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center -space-x-2">
                        {project.contributors?.map((contributor) => (
                          <div
                            key={contributor._id}
                            className="cursor-pointer hover:scale-105 transition border-2 border-ks-surface rounded-full"
                            onClick={() => setSelectedContributor(contributor)}
                            title={contributor.name}
                          >
                            <ProfilePic name={contributor.name} size="w-7 h-7" textSize="text-xs" />
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="p-10 text-center text-ks-subtle texture-floral">
                    No completed projects on record yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contributor Profile Popup */}
      {selectedContributor && (
        <div
          className="fixed inset-0 flex justify-center items-center z-50 p-4 backdrop-blur-xs"
          style={{ backgroundColor: "var(--ks-bg-overlay)" }}
        >
          <div className="bg-ks-surface border border-ks-border p-6 rounded-2xl shadow-ks-lg w-80 text-center flex flex-col items-center texture-parchment">
            <ProfilePic name={selectedContributor.name} size="w-16 h-16" textSize="text-2xl" />
            <h3 className="mt-3 font-display text-lg font-bold text-ks-heading">
              {selectedContributor.name}
            </h3>
            <p className="text-xs text-ks-body">
              {selectedContributor.role || selectedContributor.accessRole}
            </p>
            <p className="text-xs font-mono text-ks-subtle mt-1">{selectedContributor.username}</p>
            <button
              className="mt-5 w-full bg-ks-secondary hover:bg-ks-muted border border-ks-border text-ks-heading text-xs font-semibold py-2 rounded-xl transition"
              onClick={() => setSelectedContributor(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeProjects;
