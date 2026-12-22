/**
 * Расширения поверх сгенерированного клиента: теги кэша, трансформации, polling.
 * Сам `api.generated.ts` руками не редактируем — обновляем через `pnpm api:gen`.
 */
import { generatedApi } from "./api.generated";

export const enhancedApi = generatedApi.enhanceEndpoints({
  addTagTypes: ["Events", "Event", "Locations", "Tickets", "Me"],
  endpoints: {
    listEvents: { providesTags: ["Events"] },
    getEvent: { providesTags: (_result, _error, { eventId }) => [{ type: "Event", id: eventId }] },
    listLocations: { providesTags: ["Locations"] },
    listTickets: { providesTags: ["Tickets"] },
    getCurrentUser: { providesTags: ["Me"] },
    createOrder: { invalidatesTags: (_result, _error, { body }) =>
      // Места бронируются — список мест показа протухает. Точный тег подставим в E3, когда появится eventId в запросе.
      body.seatIds.length ? ["Events"] : [] },
    payOrder: { invalidatesTags: ["Tickets", "Events"] },
    login: { invalidatesTags: ["Me"] },
    register: { invalidatesTags: ["Me"] },
  },
});

export * from "./api.generated";
