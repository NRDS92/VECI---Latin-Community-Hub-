import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DiscoveryTabs from "@/components/discovery/DiscoveryTabs";

vi.mock("@/components/location/LocationSelector", () => ({
  default: () => <input aria-label="Buscar ciudad" />,
}));

afterEach(cleanup);

function renderFilters() {
  const onChange = vi.fn();
  const onCategoryChange = vi.fn();

  render(
    <DiscoveryTabs
      activeType="all"
      onChange={onChange}
      location={null}
      onLocationChange={vi.fn()}
      date=""
      onDateChange={vi.fn()}
      category="all"
      onCategoryChange={onCategoryChange}
    />,
  );

  return { onChange, onCategoryChange };
}

describe("Discover filters", () => {
  it("renders a single keyboard control for each filter and preserves the category reset", () => {
    const { onChange, onCategoryChange } = renderFilters();

    expect(screen.getAllByRole("group", { name: "Tipo de contenido" })).toHaveLength(1);
    expect(screen.getAllByLabelText("Filtrar eventos por fecha")).toHaveLength(1);
    expect(screen.getAllByRole("combobox", { name: "Filtrar por categoría" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Profesionales" }));
    expect(onChange).toHaveBeenCalledWith("freelancers");
    expect(onCategoryChange).toHaveBeenCalledWith("all");
  });

  it("dismisses the city disclosure with Escape and returns focus to its trigger", () => {
    renderFilters();
    const trigger = screen.getByRole("button", { name: /Seleccionar ciudad/ });
    fireEvent.click(trigger);
    const search = screen.getByRole("textbox", { name: "Buscar ciudad" });
    search.focus();

    fireEvent.keyDown(search, { key: "Escape" });

    expect(screen.queryByRole("textbox", { name: "Buscar ciudad" })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });
});
