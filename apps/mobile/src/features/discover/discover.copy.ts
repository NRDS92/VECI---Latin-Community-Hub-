import type { DiscoverType } from "./types/discover.types";

export const discoveryCopy = {
  en: {
    tabs: { all: "All", events: "Events", businesses: "Businesses", freelancers: "Professionals", communities: "Communities" },
    search: "Search Discovery", city: "City", searchCities: "Search cities", noCities: "No matching cities",
    anyCity: "Any city", date: "Date", filters: "Filters", reset: "Reset filters", close: "Close",
    anyCategory: "All categories", anyDate: "Any date", today: "Today", weekend: "Weekend",
    custom: "Pick date", confirm: "Confirm", unavailableCity: "Choose a supported city to discover Communities.",
    loading: "Loading…", failed: "Couldn’t load Discovery", retry: "Retry", empty: "No results match these filters.",
  },
  es: {
    tabs: { all: "Todo", events: "Eventos", businesses: "Negocios", freelancers: "Profesionales", communities: "Comunidades" },
    search: "Buscar en Descubrir", city: "Ciudad", searchCities: "Buscar ciudades", noCities: "No hay ciudades coincidentes",
    anyCity: "Cualquier ciudad", date: "Fecha", filters: "Filtros", reset: "Restablecer filtros", close: "Cerrar",
    anyCategory: "Todas las categorías", anyDate: "Cualquier fecha", today: "Hoy", weekend: "Fin de semana",
    custom: "Elegir fecha", confirm: "Confirmar", unavailableCity: "Elige una ciudad disponible para descubrir comunidades.",
    loading: "Cargando…", failed: "No se pudo cargar Descubrir", retry: "Reintentar", empty: "Ningún resultado coincide con estos filtros.",
  },
  de: {
    tabs: { all: "Alles", events: "Events", businesses: "Geschäfte", freelancers: "Fachkräfte", communities: "Communitys" },
    search: "In Entdecken suchen", city: "Stadt", searchCities: "Städte suchen", noCities: "Keine passenden Städte",
    anyCity: "Beliebige Stadt", date: "Datum", filters: "Filter", reset: "Filter zurücksetzen", close: "Schließen",
    anyCategory: "Alle Kategorien", anyDate: "Beliebiges Datum", today: "Heute", weekend: "Wochenende",
    custom: "Datum auswählen", confirm: "Bestätigen", unavailableCity: "Wähle eine verfügbare Stadt, um Communitys zu entdecken.",
    loading: "Wird geladen…", failed: "Entdecken konnte nicht geladen werden", retry: "Erneut versuchen", empty: "Keine Ergebnisse für diese Filter.",
  },
};

export type DiscoveryLocale = keyof typeof discoveryCopy;
export type DiscoveryCopy = (typeof discoveryCopy)[DiscoveryLocale];

const categoryLabels: Record<string, readonly [string, string, string]> = {
  restaurant: ["Restaurant", "Restaurante", "Restaurant"], cafe: ["Café", "Cafetería", "Café"],
  bar: ["Bar", "Bar", "Bar"], bakery: ["Bakery", "Panadería", "Bäckerei"],
  catering: ["Catering", "Catering", "Catering"], club: ["Club", "Club", "Club"],
  event_venue: ["Event venue", "Espacio para eventos", "Veranstaltungsort"],
  event_organizer: ["Event organizer", "Organizador de eventos", "Eventveranstalter"],
  cultural_center: ["Cultural center", "Centro cultural", "Kulturzentrum"],
  dance_school: ["Dance school", "Escuela de baile", "Tanzschule"],
  beauty_salon: ["Beauty salon", "Salón de belleza", "Schönheitssalon"],
  barbershop: ["Barbershop", "Barbería", "Barbershop"], agency: ["Agency", "Agencia", "Agentur"],
  translator: ["Translator", "Traductor", "Übersetzer"], photographer: ["Photographer", "Fotógrafo", "Fotograf"],
  freelancer: ["Freelancer", "Independiente", "Freiberufler"],
  latin_store: ["Latin store", "Tienda latina", "Lateinamerikanischer Laden"],
  supermarket: ["Supermarket", "Supermercado", "Supermarkt"], clothing: ["Clothing", "Ropa", "Bekleidung"],
  product_seller: ["Product seller", "Vendedor de productos", "Händler"],
  language_school: ["Language school", "Escuela de idiomas", "Sprachschule"],
  academy: ["Academy", "Academia", "Akademie"], private_teacher: ["Tutor", "Profesor particular", "Privatlehrer"],
  clinic: ["Clinic", "Clínica", "Klinik"], gym: ["Gym", "Gimnasio", "Fitnessstudio"],
  food: ["Food", "Gastronomía", "Essen"], culture: ["Culture", "Cultura", "Kultur"],
  sports: ["Sports", "Deportes", "Sport"], health: ["Health", "Salud", "Gesundheit"],
  party: ["Party", "Fiesta", "Party"], meetup: ["Meetup", "Encuentro", "Treffen"], concert: ["Concert", "Concierto", "Konzert"],
  services: ["Services", "Servicios", "Dienstleistungen"], shopping: ["Shopping", "Compras", "Einkaufen"],
  entertainment: ["Entertainment", "Entretenimiento", "Unterhaltung"], education: ["Education", "Educación", "Bildung"],
  home_services: ["Home services", "Servicios a domicilio", "Haushaltsdienste"],
  repair: ["Repairs", "Reparaciones", "Reparaturen"],
  design_creative: ["Design & creative", "Diseño y creatividad", "Design & Kreatives"],
  beauty_wellness: ["Beauty & wellness", "Belleza y bienestar", "Beauty & Wellness"],
  photography: ["Photography", "Fotografía", "Fotografie"],
  education_tutoring: ["Tutoring", "Clases particulares", "Nachhilfe"],
  translation: ["Translation", "Traducción", "Übersetzung"],
  gardening: ["Gardening", "Jardinería", "Gartenarbeit"],
  crafts_products: ["Crafts & products", "Artesanía y productos", "Handwerk & Produkte"],
  pet_care: ["Pet care", "Cuidado de mascotas", "Tierbetreuung"],
  childcare: ["Childcare", "Cuidado infantil", "Kinderbetreuung"],
  consulting: ["Consulting", "Consultoría", "Beratung"],
  marketing: ["Marketing", "Marketing", "Marketing"], other: ["Other", "Otros", "Sonstiges"],
};

export function discoveryCategoryLabel(value: string, locale: DiscoveryLocale) {
  return categoryLabels[value]?.[{ en: 0, es: 1, de: 2 }[locale]] ?? value;
}

export const discoveryTabs: readonly DiscoverType[] = ["all", "events", "businesses", "freelancers", "communities"];
