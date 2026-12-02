import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/primitives/Button";
import { IconButton } from "@/components/ui/primitives/IconButton";
import { Text } from "@/components/ui/primitives/Text";

describe("VECI primitives", () => {
  it("keeps heading semantics independent from typography", () => {
    render(<Text as="h2" variant="metadata" tone="muted">Straße y corazón</Text>);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toHaveAttribute("data-typography", "metadata");
    expect(heading).toHaveAttribute("data-tone", "muted");
  });

  it("preserves native button and submit behavior", () => {
    const submit = vi.fn(event => event.preventDefault());
    render(<form onSubmit={submit}><Button>Preview</Button><Button type="submit">Save</Button></form>);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("retains a loading name and prevents activation in both blocked states", () => {
    const click = vi.fn();
    render(<><Button loading onClick={click}>Saving</Button><Button disabled onClick={click}>Unavailable</Button></>);
    const busy = screen.getByRole("button", { name: "Saving", busy: true });
    const blocked = screen.getByRole("button", { name: "Unavailable" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    expect(blocked).toBeDisabled();
    fireEvent.click(busy);
    fireEvent.click(blocked);
    expect(click).not.toHaveBeenCalled();
  });

  it("names icon actions independently from their decorative glyphs", () => {
    render(<IconButton icon={<svg><title>Bookmark graphic</title></svg>} label="Eintrag merken" pressed />);
    expect(screen.getByRole("button", { name: "Eintrag merken", pressed: true })).toBeVisible();
    expect(screen.queryByTitle("Bookmark graphic")?.closest("[aria-hidden='true']")).not.toBeNull();
  });
});
