import { baseApi as api } from "../base-api";
const injectedRtkApi = api.injectEndpoints({
  endpoints: (build) => ({
    register: build.mutation<RegisterApiResponse, RegisterApiArg>({
      query: (queryArg) => ({
        url: `/api/auth/register`,
        method: "POST",
        body: queryArg.credentials,
      }),
    }),
    login: build.mutation<LoginApiResponse, LoginApiArg>({
      query: (queryArg) => ({
        url: `/api/auth/login`,
        method: "POST",
        body: queryArg.credentials,
      }),
    }),
    getCurrentUser: build.query<
      GetCurrentUserApiResponse,
      GetCurrentUserApiArg
    >({
      query: () => ({ url: `/api/users/me` }),
    }),
    createOrganizer: build.mutation<
      CreateOrganizerApiResponse,
      CreateOrganizerApiArg
    >({
      query: (queryArg) => ({
        url: `/api/organizer`,
        method: "POST",
        body: queryArg.credentials,
      }),
    }),
    setUserBlocked: build.mutation<
      SetUserBlockedApiResponse,
      SetUserBlockedApiArg
    >({
      query: (queryArg) => ({
        url: `/api/user/${queryArg.userId}/block`,
        method: "PUT",
        body: queryArg.body,
      }),
    }),
    createEventTemplate: build.mutation<
      CreateEventTemplateApiResponse,
      CreateEventTemplateApiArg
    >({
      query: (queryArg) => ({
        url: `/api/event-templates`,
        method: "POST",
        body: queryArg.body,
      }),
    }),
    listEventTemplates: build.query<
      ListEventTemplatesApiResponse,
      ListEventTemplatesApiArg
    >({
      query: () => ({ url: `/api/event-templates` }),
    }),
    createEvent: build.mutation<CreateEventApiResponse, CreateEventApiArg>({
      query: (queryArg) => ({
        url: `/api/events`,
        method: "POST",
        body: queryArg.body,
      }),
    }),
    listEvents: build.query<ListEventsApiResponse, ListEventsApiArg>({
      query: () => ({ url: `/api/events` }),
    }),
    getEvent: build.query<GetEventApiResponse, GetEventApiArg>({
      query: (queryArg) => ({ url: `/api/events/${queryArg.eventId}` }),
    }),
    createLocation: build.mutation<
      CreateLocationApiResponse,
      CreateLocationApiArg
    >({
      query: (queryArg) => ({
        url: `/api/locations`,
        method: "POST",
        body: queryArg.locationInput,
      }),
    }),
    listLocations: build.query<ListLocationsApiResponse, ListLocationsApiArg>({
      query: () => ({ url: `/api/locations` }),
    }),
    createOrder: build.mutation<CreateOrderApiResponse, CreateOrderApiArg>({
      query: (queryArg) => ({
        url: `/api/orders`,
        method: "POST",
        body: queryArg.body,
      }),
    }),
    payOrder: build.mutation<PayOrderApiResponse, PayOrderApiArg>({
      query: (queryArg) => ({
        url: `/api/orders/${queryArg.orderId}/pay`,
        method: "POST",
        body: queryArg.body,
      }),
    }),
    listTickets: build.query<ListTicketsApiResponse, ListTicketsApiArg>({
      query: () => ({ url: `/api/tickets` }),
    }),
  }),
  overrideExisting: false,
});
export { injectedRtkApi as generatedApi };
export type RegisterApiResponse =
  /** status 200 Пользователь зарегистрирован (токен бессрочный по документации бэкенда). */ TokenResponse;
export type RegisterApiArg = {
  credentials: Credentials;
};
export type LoginApiResponse =
  /** status 200 Пользователь аутентифицирован. */ TokenResponse;
export type LoginApiArg = {
  credentials: Credentials;
};
export type GetCurrentUserApiResponse =
  /** status 200 Информация о пользователе. */ User;
export type GetCurrentUserApiArg = void;
export type CreateOrganizerApiResponse =
  /** status 201 Организатор создан. */ User;
export type CreateOrganizerApiArg = {
  credentials: Credentials;
};
export type SetUserBlockedApiResponse =
  /** status 200 Состояние блокировки изменено. */ User;
export type SetUserBlockedApiArg = {
  userId: string;
  body: {
    blocked: boolean;
  };
};
export type CreateEventTemplateApiResponse =
  /** status 201 Шаблон создан. */ IdResponse;
export type CreateEventTemplateApiArg = {
  body: {
    data: EventTemplateInput;
    images?: Blob[];
    videos?: Blob[];
  };
};
export type ListEventTemplatesApiResponse =
  /** status 200 Список шаблонов (пустой массив, если их нет). */ {
    content: EventTemplate[];
  };
export type ListEventTemplatesApiArg = void;
export type CreateEventApiResponse =
  /** status 201 Мероприятие создано. */ IdResponse;
export type CreateEventApiArg = {
  body: {
    templateId: string;
    startsAt: string;
    endsAt: string;
  };
};
export type ListEventsApiResponse =
  /** status 200 Список мероприятий (пустой массив, если их нет). */ {
    content: EventSummary[];
  };
export type ListEventsApiArg = void;
export type GetEventApiResponse =
  /** status 200 Мероприятие. Координаты мест берутся из `GET /api/locations` по общему UUID места (`seatId`). */ EventDetails;
export type GetEventApiArg = {
  eventId: string;
};
export type CreateLocationApiResponse =
  /** status 201 Зал создан. */ IdResponse;
export type CreateLocationApiArg = {
  locationInput: LocationInput;
};
export type ListLocationsApiResponse =
  /** status 200 Список залов (пустой массив, если их нет). */ {
    content: Location[];
  };
export type ListLocationsApiArg = void;
export type CreateOrderApiResponse =
  /** status 201 Заказ создан. */ OrderCreated;
export type CreateOrderApiArg = {
  body: {
    seatIds: string[];
  };
};
export type PayOrderApiResponse =
  /** status 200 Заказ оплачен. */ PaymentResult;
export type PayOrderApiArg = {
  orderId: string;
  body: {
    /** Тестовый платёжный метод. */
    paymentMethodId:
      "pm_mock_success" | "pm_mock_declined" | "pm_mock_insufficient_funds";
  };
};
export type ListTicketsApiResponse =
  /** status 200 Список билетов (пустой массив, если их нет). Поле `code` используется для QR. */ {
    content: Ticket[];
  };
export type ListTicketsApiArg = void;
export type TokenResponse = {
  /** JWT, по документации бэкенда бессрочный, refresh-токена нет. */
  accessToken: string;
};
export type ErrorResponse = {
  /** Текст на английском, для показа пользователю не подходит. Кода ошибки нет. */
  message: string;
};
export type Credentials = {
  email: string;
  password: string;
};
export type Role = "PURCHASER" | "ORGANIZER" | "ADMIN";
export type User = {
  id: string;
  email: string;
  role: Role;
  blocked: boolean;
  createdAt: string;
};
export type IdResponse = {
  id: string;
};
export type TicketPrices = {
  [key: string]: number;
};
export type EventTemplateInput = {
  name: string;
  description: string;
  locationId: string;
  ticketPrices: TicketPrices;
};
export type EventTemplate = EventTemplateInput & {
  id: string;
  images: string[];
  videos: string[];
  createdAt: string;
};
export type LocationBrief = {
  id: string;
  name: string;
  /** Город входит в строку адреса, отдельного поля города и часового пояса нет. */
  address: string;
};
export type EventSummary = {
  id: string;
  name: string;
  description: string;
  location: LocationBrief;
  /** Одна картинка для карточки. */
  image?: string;
  startsAt: string;
  endsAt: string;
  ticketPrices: TicketPrices;
};
export type SeatCategory = "STANDARD" | "PREMIUM";
export type SeatStatus = "AVAILABLE" | "RESERVED" | "SOLD";
export type EventSeat = {
  id: string;
  row: number;
  number: number;
  category: SeatCategory;
  status: SeatStatus;
};
export type EventDetails = {
  id: string;
  organizerId: string;
  name: string;
  description: string;
  location: LocationBrief;
  images: string[];
  videos: string[];
  startsAt: string;
  endsAt: string;
  ticketPrices: TicketPrices;
  seats: EventSeat[];
  createdAt: string;
};
export type Point = {
  x: number;
  y: number;
};
export type SeatShape = {
  /** Общий UUID места (тот же `seatId`, что в `EventSeat.id`). Только в ответах.
    Бэкенд обещал добавить; в документации пока нет, фронт читает как опциональное поле.
     */
  id?: string;
  row: number;
  number: number;
  category: SeatCategory;
  /** Ровно четыре угла по часовой стрелке от левого верхнего. */
  coordinates: Point[];
};
export type LocationInput = {
  name: string;
  address: string;
  description: string;
  seats: SeatShape[];
};
export type Location = LocationInput & {
  id: string;
};
export type OrderCreated = {
  id: string;
  /** Ссылка на страницу оплаты. */
  payLink: string;
  /** Сумма заказа, целые рубли (сбор включён). */
  totalPrice: number;
  /** Конец 15-минутной брони. */
  expiresAt: string;
};
export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "CANCELED";
export type PaymentResult = {
  id: string;
  status: OrderStatus;
  paidAt: string;
  /** Ссылка, на которую пользователя перенаправляют после успешной оплаты. */
  storeLink: string;
};
export type Ticket = {
  id: string;
  orderId: string;
  event: {
    id: string;
    name: string;
    startsAt: string;
    endsAt: string;
    location: {
      name: string;
      address: string;
    };
  };
  seat: {
    row: number;
    number: number;
    category: SeatCategory;
  };
  /** Цена билета, целые рубли. */
  price: number;
  /** Уникальный код билета, из него фронт строит QR. */
  code: string;
  createdAt: string;
};
export const {
  useRegisterMutation,
  useLoginMutation,
  useGetCurrentUserQuery,
  useCreateOrganizerMutation,
  useSetUserBlockedMutation,
  useCreateEventTemplateMutation,
  useListEventTemplatesQuery,
  useCreateEventMutation,
  useListEventsQuery,
  useGetEventQuery,
  useCreateLocationMutation,
  useListLocationsQuery,
  useCreateOrderMutation,
  usePayOrderMutation,
  useListTicketsQuery,
} = injectedRtkApi;
