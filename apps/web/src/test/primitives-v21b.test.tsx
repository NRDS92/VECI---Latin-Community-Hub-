import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Avatar } from "@/components/ui/primitives/Avatar";
import { Badge } from "@/components/ui/primitives/Badge";
import { Button } from "@/components/ui/primitives/Button";
import { Divider } from "@/components/ui/primitives/Divider";
import { Text } from "@/components/ui/primitives/Text";

describe("VECI V2.1B primitives", () => {
  afterEach(cleanup);

  it.each(["neutral", "success", "warning", "error", "info"] as const)(
    "renders the %s badge as localized, static content", tone => {
      render(<Badge label="Información sobre horarios y accesibilidad" tone={tone} size="sm"
        icon={<svg data-testid="badge-icon" />} />);
      const badge = screen.getByText("Información sobre horarios y accesibilidad").parentElement;
      expect(badge).toHaveAttribute("data-tone", tone);
      expect(badge).toHaveAttribute("data-size", "sm");
      expect(badge).not.toHaveAttribute("tabindex");
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.getByTestId("badge-icon").closest("[aria-hidden='true']")).not.toBeNull();
    },
  );

  it("keeps Avatar identity stable through loading, image success and source failure", () => {
    const { rerender } = render(<Avatar src="/portrait.png" label="Alex Rivera" initials="AR" size="lg" />);
    const initial = screen.getByRole("img", { name: "Alex Rivera" });
    expect(initial).toHaveAttribute("data-image-state", "loading");
    expect(initial).toHaveAttribute("data-size", "lg");
    fireEvent.load(initial.querySelector("img")!);
    expect(initial).toHaveAttribute("data-image-state", "ready");
    expect(screen.getAllByRole("img")).toHaveLength(1);
    rerender(<Avatar src="/broken.png" label="Alex Rivera" initials="AR" size="lg" />);
    const changed = screen.getByRole("img", { name: "Alex Rivera" });
    expect(changed).toHaveAttribute("data-image-state", "loading");
    fireEvent.error(changed.querySelector("img")!);
    expect(changed).toHaveAttribute("data-image-state", "error");
    expect(changed).toHaveAttribute("data-size", "lg");
    expect(screen.getByText("AR")).toHaveAttribute("aria-hidden", "true");
  });

  it("supports a labeled generic fallback and a hidden decorative Avatar", () => {
    render(<><Avatar label="Community member" /><Avatar decorative initials="LV" /></>);
    expect(screen.getByRole("img", { name: "Community member" })).toHaveAttribute("data-image-state", "missing");
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByText("LV").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("exposes only the meaningful Divider in the accessibility tree", () => {
    const { container } = render(<><Divider /><Divider decorative /></>);
    expect(container.querySelectorAll("hr")).toHaveLength(2);
    expect(screen.getAllByRole("separator")).toHaveLength(1);
  });

  it("blocks native submit while loading and restores it afterwards", () => {
    const submit = vi.fn(event => event.preventDefault());
    const renderForm = (loading: boolean) => <form onSubmit={submit}><Button type="submit" loading={loading}>Save</Button></form>;
    const { rerender } = render(renderForm(false));
    const button = screen.getByRole("button", { name: "Save" });
    button.focus();
    rerender(renderForm(true));
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button);
    expect(submit).not.toHaveBeenCalled();
    rerender(renderForm(false));
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("keeps metadata non-semantic and default-toned unless the caller opts in", () => {
    render(<Text variant="metadata">Published today</Text>);
    const text = screen.getByText("Published today");
    expect(text.tagName).toBe("SPAN");
    expect(text).toHaveAttribute("data-tone", "default");
  });
});
