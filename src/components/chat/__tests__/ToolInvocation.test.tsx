import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolInvocation } from "../ToolInvocation";

afterEach(() => {
  cleanup();
});

describe("ToolInvocation", () => {
  describe("str_replace_editor", () => {
    it("shows filename when creating a file", () => {
      render(<ToolInvocation toolName="str_replace_editor" args={{ command: "create", path: "/components/Button.jsx" }} state="call" />);
      expect(screen.getByText("Creating Button.jsx")).toBeDefined();
    });

    it("shows filename when editing via str_replace", () => {
      render(<ToolInvocation toolName="str_replace_editor" args={{ command: "str_replace", path: "/App.jsx" }} state="call" />);
      expect(screen.getByText("Editing App.jsx")).toBeDefined();
    });

    it("shows filename when editing via insert", () => {
      render(<ToolInvocation toolName="str_replace_editor" args={{ command: "insert", path: "/App.jsx" }} state="call" />);
      expect(screen.getByText("Editing App.jsx")).toBeDefined();
    });

    it("shows filename when reading a file", () => {
      render(<ToolInvocation toolName="str_replace_editor" args={{ command: "view", path: "/utils.ts" }} state="call" />);
      expect(screen.getByText("Reading utils.ts")).toBeDefined();
    });

    it("falls back gracefully when path is missing", () => {
      render(<ToolInvocation toolName="str_replace_editor" args={{ command: "create" }} state="call" />);
      expect(screen.getByText("Creating file")).toBeDefined();
    });
  });

  describe("file_manager", () => {
    it("shows both filenames when renaming", () => {
      render(<ToolInvocation toolName="file_manager" args={{ command: "rename", path: "/old.jsx", new_path: "/new.jsx" }} state="call" />);
      expect(screen.getByText("Renaming old.jsx to new.jsx")).toBeDefined();
    });

    it("shows filename when deleting", () => {
      render(<ToolInvocation toolName="file_manager" args={{ command: "delete", path: "/Button.jsx" }} state="call" />);
      expect(screen.getByText("Deleting Button.jsx")).toBeDefined();
    });
  });

  describe("unknown tool", () => {
    it("falls back to the raw tool name", () => {
      render(<ToolInvocation toolName="some_unknown_tool" args={{}} state="call" />);
      expect(screen.getByText("some_unknown_tool")).toBeDefined();
    });
  });

  describe("done state", () => {
    it("shows a spinner while in progress", () => {
      const { container } = render(<ToolInvocation toolName="str_replace_editor" args={{ command: "create", path: "/App.jsx" }} state="call" />);
      expect(container.querySelector(".animate-spin")).toBeTruthy();
    });

    it("shows a green dot when complete", () => {
      const { container } = render(<ToolInvocation toolName="str_replace_editor" args={{ command: "create", path: "/App.jsx" }} state="result" result="File created" />);
      expect(container.querySelector(".bg-emerald-500")).toBeTruthy();
      expect(container.querySelector(".animate-spin")).toBeFalsy();
    });
  });
});
