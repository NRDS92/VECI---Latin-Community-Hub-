export const eventDetailCopy = {
  en: {
    back: "Back", share: "Share event", favorite: "Add to favorites", unfavorite: "Remove from favorites",
    official: "Official event", communityEvent: "Community event", organizer: "Organizer", community: "Community",
    business: "Business", tickets: "Get tickets", attend: "Attend", going: "Going", login: "Sign in to attend",
    about: "About the event", goodToKnow: "Good to know", gallery: "Gallery", contact: "Contact", location: "Location",
    directions: "Get directions", related: "Related events", free: "Free admission", paid: "Paid admission",
    close: "Close", previous: "Previous image", next: "Next image", loading: "Loading event…", unavailable: "This event is unavailable.", retry: "Try again",
    failed: "Unable to complete the action.", profileUnavailable: "The public organizer profile is unavailable.",
    mapUnavailable: "Map preview unavailable", image: "Event image", website: "Website", email: "Email", phone: "Phone",
  },
  es: {
    back: "Volver", share: "Compartir evento", favorite: "Añadir a favoritos", unfavorite: "Quitar de favoritos",
    official: "Evento oficial", communityEvent: "Evento comunitario", organizer: "Organizador", community: "Comunidad",
    business: "Negocio", tickets: "Conseguir entradas", attend: "Asistir", going: "Asistiré", login: "Inicia sesión para asistir",
    about: "Acerca del evento", goodToKnow: "Información útil", gallery: "Galería", contact: "Contacto", location: "Ubicación",
    directions: "Cómo llegar", related: "Eventos relacionados", free: "Entrada gratuita", paid: "Entrada de pago",
    close: "Cerrar", previous: "Imagen anterior", next: "Imagen siguiente", loading: "Cargando evento…", unavailable: "Este evento no está disponible.", retry: "Reintentar",
    failed: "No se pudo completar la acción.", profileUnavailable: "El perfil público del organizador no está disponible.",
    mapUnavailable: "Vista previa del mapa no disponible", image: "Imagen del evento", website: "Sitio web", email: "Correo electrónico", phone: "Teléfono",
  },
  de: {
    back: "Zurück", share: "Event teilen", favorite: "Zu Favoriten hinzufügen", unfavorite: "Aus Favoriten entfernen",
    official: "Offizielles Event", communityEvent: "Community-Event", organizer: "Veranstalter", community: "Community",
    business: "Unternehmen", tickets: "Tickets kaufen", attend: "Teilnehmen", going: "Nehme teil", login: "Zur Teilnahme anmelden",
    about: "Über das Event", goodToKnow: "Gut zu wissen", gallery: "Galerie", contact: "Kontakt", location: "Standort",
    directions: "Route anzeigen", related: "Ähnliche Events", free: "Eintritt frei", paid: "Kostenpflichtig",
    close: "Schließen", previous: "Vorheriges Bild", next: "Nächstes Bild", loading: "Event wird geladen…", unavailable: "Dieses Event ist nicht verfügbar.", retry: "Erneut versuchen",
    failed: "Die Aktion ist fehlgeschlagen.", profileUnavailable: "Das öffentliche Profil des Veranstalters ist nicht verfügbar.",
    mapUnavailable: "Kartenvorschau nicht verfügbar", image: "Eventbild", website: "Website", email: "E-Mail", phone: "Telefon",
  },
};

export type EventDetailCopy = typeof eventDetailCopy[keyof typeof eventDetailCopy];
