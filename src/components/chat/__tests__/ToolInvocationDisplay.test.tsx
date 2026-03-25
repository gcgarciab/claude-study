import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolInvocationDisplay } from "../ToolInvocationDisplay";

afterEach(() => {
  cleanup();
});

describe("ToolInvocationDisplay", () => {
  describe("str_replace_editor", () => {
    it("shows 'Creating' for create command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "result",
            args: { command: "create", path: "/App.jsx" },
            result: "File created",
          }}
        />
      );
      expect(screen.getByText("Creating App.jsx")).toBeDefined();
    });

    it("shows 'Editing' for str_replace command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "result",
            args: { command: "str_replace", path: "/components/Button.jsx" },
            result: "Replaced",
          }}
        />
      );
      expect(screen.getByText("Editing Button.jsx")).toBeDefined();
    });

    it("shows 'Editing' for insert command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "result",
            args: { command: "insert", path: "/utils/helpers.js" },
            result: "Inserted",
          }}
        />
      );
      expect(screen.getByText("Editing helpers.js")).toBeDefined();
    });

    it("shows 'Reading' for view command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "result",
            args: { command: "view", path: "/App.jsx" },
            result: "file contents",
          }}
        />
      );
      expect(screen.getByText("Reading App.jsx")).toBeDefined();
    });

    it("shows 'Modifying' for unknown command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "result",
            args: { command: "undo_edit", path: "/App.jsx" },
            result: "Error",
          }}
        />
      );
      expect(screen.getByText("Modifying App.jsx")).toBeDefined();
    });
  });

  describe("file_manager", () => {
    it("shows 'Deleting' for delete command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "file_manager",
            state: "result",
            args: { command: "delete", path: "/old-file.jsx" },
            result: { success: true },
          }}
        />
      );
      expect(screen.getByText("Deleting old-file.jsx")).toBeDefined();
    });

    it("shows 'Renaming' with both file names for rename command", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "file_manager",
            state: "result",
            args: { command: "rename", path: "/old.jsx", new_path: "/new.jsx" },
            result: { success: true },
          }}
        />
      );
      expect(screen.getByText("Renaming old.jsx → new.jsx")).toBeDefined();
    });
  });

  describe("loading state", () => {
    it("shows spinner when tool is in progress", () => {
      const { container } = render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "call",
            args: { command: "create", path: "/App.jsx" },
          }}
        />
      );
      expect(container.querySelector(".animate-spin")).toBeDefined();
    });

    it("shows no spinner when tool is complete", () => {
      const { container } = render(
        <ToolInvocationDisplay
          tool={{
            toolName: "str_replace_editor",
            state: "result",
            args: { command: "create", path: "/App.jsx" },
            result: "Created",
          }}
        />
      );
      expect(container.querySelector(".animate-spin")).toBeNull();
    });
  });

  describe("unknown tool", () => {
    it("falls back to showing the tool name", () => {
      render(
        <ToolInvocationDisplay
          tool={{
            toolName: "some_other_tool",
            state: "result",
            args: {},
            result: "done",
          }}
        />
      );
      expect(screen.getByText("some_other_tool")).toBeDefined();
    });
  });
});
