import { render, screen, cleanup } from "@testing-library/react";
import { describe, test, expect, afterEach } from "vitest";

afterEach(cleanup);
import { ToolCallBadge } from "../ToolCallBadge";

describe("ToolCallBadge — str_replace_editor", () => {
  test("shows 'Creating' for create command", () => {
    render(<ToolCallBadge toolName="str_replace_editor" args={{ command: "create", path: "/Card.jsx" }} done={false} />);
    expect(screen.getByText("Creating Card.jsx")).toBeTruthy();
  });

  test("shows 'Editing' for str_replace command", () => {
    render(<ToolCallBadge toolName="str_replace_editor" args={{ command: "str_replace", path: "/App.jsx" }} done={false} />);
    expect(screen.getByText("Editing App.jsx")).toBeTruthy();
  });

  test("shows 'Editing' for insert command", () => {
    render(<ToolCallBadge toolName="str_replace_editor" args={{ command: "insert", path: "/App.jsx" }} done={false} />);
    expect(screen.getByText("Editing App.jsx")).toBeTruthy();
  });

  test("shows 'Reading' for view command", () => {
    render(<ToolCallBadge toolName="str_replace_editor" args={{ command: "view", path: "/utils/helpers.ts" }} done={false} />);
    expect(screen.getByText("Reading helpers.ts")).toBeTruthy();
  });

  test("extracts filename from nested path", () => {
    render(<ToolCallBadge toolName="str_replace_editor" args={{ command: "create", path: "/components/ui/Button.tsx" }} done={false} />);
    expect(screen.getByText("Creating Button.tsx")).toBeTruthy();
  });
});

describe("ToolCallBadge — file_manager", () => {
  test("shows rename with old and new filename", () => {
    render(<ToolCallBadge toolName="file_manager" args={{ command: "rename", path: "/Old.jsx", new_path: "/New.jsx" }} done={false} />);
    expect(screen.getByText("Renaming Old.jsx → New.jsx")).toBeTruthy();
  });

  test("shows 'Deleting' for delete command", () => {
    render(<ToolCallBadge toolName="file_manager" args={{ command: "delete", path: "/Unused.jsx" }} done={false} />);
    expect(screen.getByText("Deleting Unused.jsx")).toBeTruthy();
  });
});

describe("ToolCallBadge — unknown tool", () => {
  test("falls back to tool name", () => {
    render(<ToolCallBadge toolName="some_other_tool" args={{}} done={false} />);
    expect(screen.getByText("some_other_tool")).toBeTruthy();
  });
});

describe("ToolCallBadge — done state", () => {
  test("renders without spinner when done", () => {
    const { container } = render(
      <ToolCallBadge toolName="str_replace_editor" args={{ command: "create", path: "/App.jsx" }} done={true} />
    );
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(container.querySelector(".bg-emerald-500")).toBeTruthy();
  });

  test("renders spinner when not done", () => {
    const { container } = render(
      <ToolCallBadge toolName="str_replace_editor" args={{ command: "create", path: "/App.jsx" }} done={false} />
    );
    expect(container.querySelector(".animate-spin")).toBeTruthy();
  });
});
