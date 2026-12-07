import React, { useContext, useState, useEffect } from "react";
import { EmployeeContext } from "../Context/EmployeeContext";
import ProfilePic from "./ProfilePic";
import { projectApi } from "../services/api";
import toast from "react-hot-toast";

const EmployeeProject = ({ setProject, project, onProjectCreated }) => {
  const { allEmployees } = useContext(EmployeeContext);
  const [selectedEmployees, setSelectedEmployees] = useState([]);

  const [projectData, setProjectData] = useState({
    title: "",
    deadline: "",
    description: "",
    contributors: [],
  });
  const [submitting, setSubmitting] = useState(false);

  function changeHandler(event) {
    const { name, value } = event.target;
    setProjectData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  }

  useEffect(() => {
    setProjectData((prev) => ({
      ...prev,
      contributors: selectedEmployees,
    }));
  }, [selectedEmployees]);

  const isFormValid =
    projectData.title.trim() !== "" &&
    projectData.description.trim() !== "" &&
    projectData.deadline.trim() !== "" &&
    projectData.contributors.length > 0;

  async function handleCreateProject(event) {
    event.preventDefault();

    if (!isFormValid) {
      toast.error("Please fill all required fields and select at least one contributor.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await projectApi.create(projectData);
      if (response.data.success) {
        toast.success("Project created successfully!");
        setProject(false);
        if (onProjectCreated) onProjectCreated();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create project");
    } finally {
      setSubmitting(false);
    }
  }

  function toggleEmployeeSelection(id) {
    setSelectedEmployees((prevSelected) =>
      prevSelected.includes(id)
        ? prevSelected.filter((empId) => empId !== id)
        : [...prevSelected, id]
    );
  }

  function closeModal(event) {
    if (event.target.id === "modal-overlay") {
      setProject(false);
    }
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center backdrop-blur-xs z-50 p-4"
      style={{ backgroundColor: "var(--ks-bg-overlay)" }}
      id="modal-overlay"
      onClick={closeModal}
    >
      <div
        className={`relative w-full max-w-xl p-6 md:p-8 bg-ks-surface border border-ks-border shadow-ks-lg rounded-3xl transition-all duration-300 max-h-[90vh] overflow-y-auto ${
          project ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-ks-border">
          <h2 className="font-display text-2xl font-bold text-ks-heading">Create New Project</h2>
          <button
            type="button"
            onClick={() => setProject(false)}
            className="text-ks-subtle hover:text-ks-heading text-lg font-bold p-1"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleCreateProject} className="flex flex-col gap-4 text-xs">
          <div>
            <label className="block font-semibold text-ks-heading mb-1">
              Project Title *
            </label>
            <input
              type="text"
              required
              onChange={changeHandler}
              name="title"
              value={projectData.title}
              className="w-full border border-ks-border bg-ks-bg text-ks-heading rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-ks-copper"
              placeholder="e.g. KeySutra Platform 2.0"
            />
          </div>

          <div>
            <label className="block font-semibold text-ks-heading mb-1">
              Project Description *
            </label>
            <textarea
              required
              rows={3}
              onChange={changeHandler}
              name="description"
              value={projectData.description}
              className="w-full border border-ks-border bg-ks-bg text-ks-heading rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-ks-copper"
              placeholder="Enter comprehensive project goals and delivery scope..."
            />
          </div>

          <div>
            <label className="block font-semibold text-ks-heading mb-1">
              Target Deadline *
            </label>
            <input
              required
              onChange={changeHandler}
              name="deadline"
              value={projectData.deadline}
              type="datetime-local"
              className="w-full border border-ks-border bg-ks-bg text-ks-heading rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-ks-copper"
            />
          </div>

          <div>
            <label className="block font-semibold text-ks-heading mb-1">
              Select Contributors ({selectedEmployees.length} selected) *
            </label>
            <div className="w-full h-44 overflow-y-auto px-2 border border-ks-border bg-ks-bg rounded-xl divide-y divide-ks-border">
              {allEmployees && allEmployees.length > 0 ? (
                allEmployees.map((employee) => {
                  const isSelected = selectedEmployees.includes(employee._id);
                  return (
                    <div
                      key={employee._id}
                      onClick={() => toggleEmployeeSelection(employee._id)}
                      className={`flex w-full items-center justify-between p-2.5 my-1 rounded-lg cursor-pointer transition ${
                        isSelected
                          ? "bg-ks-secondary text-ks-primary border border-ks-copper font-semibold"
                          : "hover:bg-ks-secondary/50 text-ks-heading"
                      }`}
                    >
                      <div className="flex flex-col">
                        <span className="text-xs font-bold">{employee.name}</span>
                        <span className="text-[10px] text-ks-body">
                          {employee.role || employee.accessRole} • {employee.username}
                        </span>
                      </div>
                      <ProfilePic name={employee.name} size="w-7 h-7" textSize="text-xs" />
                    </div>
                  );
                })
              ) : (
                <p className="p-4 text-center text-ks-subtle">Loading team members...</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-3 pt-3 border-t border-ks-border">
            <button
              type="button"
              onClick={() => setProject(false)}
              className="px-4 py-2 bg-ks-secondary hover:bg-ks-muted border border-ks-border text-ks-heading rounded-xl font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl font-semibold shadow-ks-sm transition disabled:opacity-50"
              style={{
                backgroundColor: "var(--ks-brand-primary)",
                color: "var(--ks-text-on-brand)",
              }}
            >
              {submitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmployeeProject;
