import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import messages from "@/messages/es.json";
import DiscoveryTabs, { canKeepCategory } from "@/components/discovery/DiscoveryTabs";

vi.mock("@/components/location/LocationSelector", () => ({
  default: () => <input aria-label="Buscar ciudad" />,
}));

afterEach(cleanup);

function renderFilters(activeType: "all" | "communities" = "all") {
  const onChange = vi.fn();
  const onCategoryChange = vi.fn();
  const onClear = vi.fn();

  render(
    <NextIntlClientProvider locale="es" messages={messages}>
    <DiscoveryTabs
      activeType={activeType}
      communitiesLabel="Comunidades"
      onChange={onChange}
      location={null}
      onLocationChange={vi.fn()}
      date=""
      onDateChange={vi.fn()}
      category="all"
      onClear={onClear}
      onCategoryChange={onCategoryChange}
    />
    </NextIntlClientProvider>,
  );

  return { onChange, onCategoryChange, onClear };
}

describe("Discover filters", () => {
  it("renders a single keyboard control for each filter and dispatches tab changes", () => {
    const { onChange, onClear } = renderFilters();

    expect(screen.getAllByRole("group", { name: "Tipo de contenido" })).toHaveLength(1);
    expect(screen.getAllByLabelText("Filtrar eventos por fecha")).toHaveLength(1);
    expect(screen.getAllByRole("combobox", { name: "Categoría" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Profesionales" }));
    expect(onChange).toHaveBeenCalledWith("freelancers");
    expect(screen.getAllByRole("searchbox")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: messages.CommunityDiscover.clear }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("shows Community categories without scope or date controls", () => {
    renderFilters("communities");
    expect(screen.getByRole("button", { name: "Comunidades" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("combobox", { name: messages.CommunityDiscover.scope })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(messages.CommunityDiscover.date)).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: messages.CommunityDiscover.categories.identity })).toBeVisible();
  });

  it("retains a compatible category and clears cross-domain categories", () => {
    expect(canKeepCategory("all", "events", "sports")).toBe(true);
    expect(canKeepCategory("events", "communities", "sports")).toBe(false);
    expect(canKeepCategory("events", "business", "sports")).toBe(false);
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
