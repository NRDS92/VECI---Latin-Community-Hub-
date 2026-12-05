import type { CommunityDiscoverCategory, CommunityDiscoverScopeKind } from "@ndrs92/contracts";

export function communityLocale(tag = Intl.DateTimeFormat().resolvedOptions().locale) {
  const language = tag.split("-")[0].toLowerCase();
  return language === "es" || language === "de" ? language : "en";
}

export const communityCopy = {
  en: {
    title: "Communities", back: "Back to Discover", search: "Search Community names",
    city: "City", category: "Category", scope: "Geographic scope", anyCity: "Any city", anyCategory: "Any category",
    anyScope: "Any scope", clear: "Clear filters", close: "Close", loading: "Loading Communities…",
    empty: "No Communities to discover yet", filteredEmpty: "No Communities match these filters",
    failed: "Couldn’t load Communities", moreFailed: "Couldn’t load more Communities",
    reconciling: "Community filters are temporarily unavailable", unavailable: "Community Discover is unavailable",
    retry: "Retry", more: "Load more", open: "Open Community",
  },
  es: {
    title: "Comunidades", back: "Volver a Descubrir", search: "Buscar por nombre de comunidad",
    city: "Ciudad", category: "Categoría", scope: "Alcance geográfico", anyCity: "Cualquier ciudad",
    anyCategory: "Cualquier categoría", anyScope: "Cualquier alcance", clear: "Borrar filtros", close: "Cerrar",
    loading: "Cargando comunidades…", empty: "Aún no hay comunidades para descubrir",
    filteredEmpty: "Ninguna comunidad coincide con estos filtros", failed: "No se pudieron cargar las comunidades",
    moreFailed: "No se pudieron cargar más comunidades", reconciling: "Los filtros de comunidades no están disponibles temporalmente",
    unavailable: "La búsqueda de comunidades no está disponible", retry: "Reintentar", more: "Cargar más", open: "Abrir comunidad",
  },
  de: {
    title: "Communitys", back: "Zurück zu Entdecken", search: "Nach Community-Namen suchen",
    city: "Stadt", category: "Kategorie", scope: "Geografischer Geltungsbereich", anyCity: "Beliebige Stadt",
    anyCategory: "Beliebige Kategorie", anyScope: "Beliebiger Geltungsbereich", clear: "Filter zurücksetzen", close: "Schließen",
    loading: "Communitys werden geladen…", empty: "Noch keine Communitys zum Entdecken",
    filteredEmpty: "Keine Community entspricht diesen Filtern", failed: "Communitys konnten nicht geladen werden",
    moreFailed: "Weitere Communitys konnten nicht geladen werden", reconciling: "Community-Filter sind vorübergehend nicht verfügbar",
    unavailable: "Community-Entdeckung ist nicht verfügbar", retry: "Erneut versuchen", more: "Mehr laden", open: "Community öffnen",
  },
};

type Labels = Record<ReturnType<typeof communityLocale>, string>;

export const communityCategoryLabels: Record<CommunityDiscoverCategory, Labels> = {
  sports: { en: "Sports & Fitness", es: "Deporte y actividad física", de: "Sport & Fitness" },
  culture: { en: "Culture & Arts", es: "Cultura y arte", de: "Kultur & Kunst" },
  social: { en: "Social & Lifestyle", es: "Vida social y estilo de vida", de: "Soziales & Lifestyle" },
  identity: { en: "Nationality & Identity", es: "Nacionalidad e identidad", de: "Nationalität & Identität" },
  business: { en: "Business & Entrepreneurship", es: "Negocios y emprendimiento", de: "Wirtschaft & Unternehmertum" },
  professional: { en: "Professional & Technology", es: "Profesiones y tecnología", de: "Beruf & Technologie" },
  education: { en: "Education & Languages", es: "Educación e idiomas", de: "Bildung & Sprachen" },
  support: { en: "Support & Wellbeing", es: "Apoyo y bienestar", de: "Unterstützung & Wohlbefinden" },
  hobbies: { en: "Hobbies & Interests", es: "Pasatiempos e intereses", de: "Hobbys & Interessen" },
  other: { en: "Other", es: "Otros", de: "Sonstiges" },
};

export const communityScopeLabels: Record<CommunityDiscoverScopeKind, Labels> = {
  local: { en: "Local", es: "Local", de: "Lokal" },
  regional: { en: "Regional", es: "Regional", de: "Regional" },
  national: { en: "National", es: "Nacional", de: "National" },
  international: { en: "International", es: "Internacional", de: "International" },
};

// Reviewed anchors from accepted Backend community-foundation.references.ts.
// Geoapify / © OpenStreetMap contributors (ODbL).
export const communityCityOptions = [
  { value: "geoapify:518d0a9c6c03d71b4059c26b97361c784940f00101f90172f4000000000000c00208920307436f6c6f676e65", label: { en: "Cologne", es: "Colonia", de: "Köln" } },
  { value: "geoapify:513dbf83faf11a1b4059d2ba57f7d99c4940f00101f9014bf4000000000000c0020892030a44757373656c646f7266", label: { en: "Düsseldorf", es: "Düsseldorf", de: "Düsseldorf" } },
  { value: "geoapify:5181221631ec681c405980be88111d5e4940f00101f9012cf4000000000000c00208920304426f6e6e", label: { en: "Bonn", es: "Bonn", de: "Bonn" } },
  { value: "geoapify:513147ea984eca2a4059cb694fc939424a40f00101f901d6f3000000000000c002089203064265726c696e", label: { en: "Berlin", es: "Berlín", de: "Berlin" } },
  { value: "geoapify:51efe3688eac00244059f855140a6cc64a40f00101f9013ef5000000000000c0020892030748616d62757267", label: { en: "Hamburg", es: "Hamburgo", de: "Hamburg" } },
  { value: "geoapify:517c0e2c47c8a00dc059dec7d11c59354440f00101f901c047510000000000c002089203064d6164726964", label: { en: "Madrid", es: "Madrid", de: "Madrid" } },
  { value: "geoapify:517009c03fa56a0140596f8c5363f8b04440f00101f9012e4f050000000000c0020892030942617263656c6f6e61", label: { en: "Barcelona", es: "Barcelona", de: "Barcelona" } },
  { value: "geoapify:5100bf901f3b5d21405926be7f98290e4940f00101f901c0f3000000000000c002089203094672616e6b66757274", label: { en: "Frankfurt am Main", es: "Fráncfort del Meno", de: "Frankfurt am Main" } },
  { value: "geoapify:518f71c5c551192d40594e000f56ad2b4a40f00101f9013bf4000000000000c002089203104672616e6b6675727420284f64657229", label: { en: "Frankfurt (Oder)", es: "Fráncfort del Óder", de: "Frankfurt (Oder)" } },
];
