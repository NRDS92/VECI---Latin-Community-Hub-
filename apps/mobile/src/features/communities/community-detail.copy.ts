import { communityLocale } from "../discover/communities/communityDiscover.copy";

const copy = {
  en: {
    back: "Back", wall: "Wall", about: "About", events: "Events", loading: "Loading…", retry: "Try again",
    unavailable: "This community is unavailable.", failed: "Unable to load this section.", saveFailed: "Unable to complete the action.",
    join: "Join community", pending: "Request pending", banned: "Membership unavailable", member: "Member", members: "Members",
    owner: "Owner", admin: "Administrator", rejected: "Request declined", manage: "Manage community",
    location: "Location", category: "Category", scope: "Community scope", interests: "Interests", administrators: "Administrators",
    membership: "Membership", open: "Open membership", approval: "Approval required", noInfo: "No further information available.",
    wallPrivate: "The wall is available to active members.", noPosts: "No publications yet.", post: "Post", write: "Share with members",
    announcement: "Announcement", pinned: "Pinned", pin: "Pin", unpin: "Unpin", poll: "Poll", options: "One option per line (2–10)",
    question: "Poll question", closePoll: "Close poll", closed: "Closed", like: "Like", unlike: "Unlike",
    comments: "Comments", hideComments: "Hide comments", comment: "Write a comment", send: "Send", noComments: "No comments yet.",
    more: "Load more", report: "Report", reported: "Report submitted", moderate: "Hide publication", cancel: "Cancel",
    upcoming: "Upcoming and ongoing", previous: "Previous events", noUpcoming: "No upcoming or ongoing events.",
    noPrevious: "No recent previous events.", createEvent: "Create an event",
  },
  es: {
    back: "Volver", wall: "Muro", about: "Información", events: "Eventos", loading: "Cargando…", retry: "Reintentar",
    unavailable: "Esta comunidad no está disponible.", failed: "No se pudo cargar esta sección.", saveFailed: "No se pudo completar la acción.",
    join: "Unirse a la comunidad", pending: "Solicitud pendiente", banned: "Membresía no disponible", member: "Miembro", members: "Miembros",
    owner: "Propietario", admin: "Administrador", rejected: "Solicitud rechazada", manage: "Gestionar comunidad",
    location: "Ubicación", category: "Categoría", scope: "Ámbito de la comunidad", interests: "Intereses", administrators: "Administradores",
    membership: "Membresía", open: "Membresía abierta", approval: "Requiere aprobación", noInfo: "No hay más información disponible.",
    wallPrivate: "El muro está disponible para los miembros activos.", noPosts: "Aún no hay publicaciones.", post: "Publicar", write: "Comparte con los miembros",
    announcement: "Anuncio", pinned: "Fijada", pin: "Fijar", unpin: "Desfijar", poll: "Encuesta", options: "Una opción por línea (2–10)",
    question: "Pregunta de la encuesta", closePoll: "Cerrar encuesta", closed: "Cerrada", like: "Me gusta", unlike: "Quitar me gusta",
    comments: "Comentarios", hideComments: "Ocultar comentarios", comment: "Escribe un comentario", send: "Enviar", noComments: "Aún no hay comentarios.",
    more: "Cargar más", report: "Denunciar", reported: "Denuncia enviada", moderate: "Ocultar publicación", cancel: "Cancelar",
    upcoming: "Próximos y en curso", previous: "Eventos anteriores", noUpcoming: "No hay eventos próximos ni en curso.",
    noPrevious: "No hay eventos anteriores recientes.", createEvent: "Crear evento",
  },
  de: {
    back: "Zurück", wall: "Pinnwand", about: "Über uns", events: "Events", loading: "Wird geladen…", retry: "Erneut versuchen",
    unavailable: "Diese Community ist nicht verfügbar.", failed: "Dieser Bereich konnte nicht geladen werden.", saveFailed: "Die Aktion ist fehlgeschlagen.",
    join: "Community beitreten", pending: "Anfrage ausstehend", banned: "Mitgliedschaft nicht verfügbar", member: "Mitglied", members: "Mitglieder",
    owner: "Inhaber", admin: "Administrator", rejected: "Anfrage abgelehnt", manage: "Community verwalten",
    location: "Standort", category: "Kategorie", scope: "Einzugsgebiet", interests: "Interessen", administrators: "Administration",
    membership: "Mitgliedschaft", open: "Offene Mitgliedschaft", approval: "Genehmigung erforderlich", noInfo: "Keine weiteren Informationen verfügbar.",
    wallPrivate: "Die Pinnwand steht aktiven Mitgliedern zur Verfügung.", noPosts: "Noch keine Beiträge.", post: "Veröffentlichen", write: "Mit Mitgliedern teilen",
    announcement: "Ankündigung", pinned: "Angeheftet", pin: "Anheften", unpin: "Lösen", poll: "Umfrage", options: "Eine Option pro Zeile (2–10)",
    question: "Umfragefrage", closePoll: "Umfrage schließen", closed: "Geschlossen", like: "Gefällt mir", unlike: "Gefällt mir nicht mehr",
    comments: "Kommentare", hideComments: "Kommentare ausblenden", comment: "Kommentar schreiben", send: "Senden", noComments: "Noch keine Kommentare.",
    more: "Mehr laden", report: "Melden", reported: "Meldung gesendet", moderate: "Beitrag ausblenden", cancel: "Abbrechen",
    upcoming: "Bevorstehend und laufend", previous: "Vergangene Events", noUpcoming: "Keine bevorstehenden oder laufenden Events.",
    noPrevious: "Keine kürzlich vergangenen Events.", createEvent: "Event erstellen",
  },
};

export function communityDetailCopy() {
  return copy[communityLocale()];
}
