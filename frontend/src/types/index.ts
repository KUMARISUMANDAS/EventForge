export type EventMode = 'Offline' | 'Online' | 'Hybrid';
export type EventStatus = 'Draft' | 'Published' | 'Completed' | 'Cancelled';
export type TicketStatus = 'Active' | 'Paused' | 'SoldOut';
export type RegistrationStatus = 'Confirmed' | 'PendingPayment' | 'CheckedIn' | 'Cancelled';
export type FormFieldType =
  | 'ShortText'
  | 'LongText'
  | 'Email'
  | 'Phone'
  | 'Number'
  | 'Dropdown'
  | 'Radio'
  | 'Checkbox'
  | 'Date';

export interface UserSummary {
  userId: string;
  fullName: string;
  email: string;
  organizationId?: string | null;
  organizationName?: string | null;
  organizationLogoUrl?: string | null;
  roles: string[];
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserSummary;
}

export interface OrganizationProfile {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string;
  logoUrl?: string | null;
  description?: string | null;
  website?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface EventItem {
  id: string;
  organizationId: string;
  organizationName: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  eventMode: EventMode;
  onlineMeetingUrl?: string | null;
  bannerImageUrl?: string | null;
  logoImageUrl?: string | null;
  galleryImageUrls: string[];
  promoVideoUrl?: string | null;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  venue?: string | null;
  fullAddress?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  organizerName: string;
  contactEmail: string;
  contactNumber: string;
  maximumCapacity: number;
  status: EventStatus;
  isRegistrationOpen: boolean;
  totalRegistrations: number;
  totalTicketsSold: number;
  createdAt: string;
  updatedAt: string;
}

export type LandingSectionType =
  | 'about'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export interface LandingPageSection {
  id: string;
  type: LandingSectionType;
  title: string;
  isVisible: boolean;
  order: number;
  content: Record<string, any>;
}

export interface EventLandingPage {
  eventId: string;
  templateKey: 'modern' | 'classic' | 'tech' | string;
  themePrimaryColor: string;
  themeAccentColor: string;
  backgroundColor: string;
  fontFamily: string;
  heroHeadline: string;
  heroSubheadline?: string | null;
  highlights: string[];
  sections: LandingPageSection[];
  updatedAt: string;
}

export interface ValidationRules {
  minLength?: number | null;
  maxLength?: number | null;
  min?: number | null;
  max?: number | null;
}

export interface FormField {
  id?: string;
  label: string;
  fieldKey: string;
  fieldType: FormFieldType;
  placeholder?: string | null;
  isRequired: boolean;
  displayOrder: number;
  options: string[];
  validationRules?: ValidationRules | null;
}

export interface TicketCategory {
  id: string;
  eventId: string;
  name: string;
  description?: string | null;
  price: number;
  totalQuantity: number;
  soldQuantity: number;
  remainingQuantity: number;
  saleStartDate?: string | null;
  saleEndDate?: string | null;
  status: TicketStatus;
  isCurrentlyAvailable: boolean;
  createdAt: string;
}

export interface RegistrationTicket {
  ticketCategoryId: string;
  ticketCategoryName: string;
  quantity: number;
  unitPrice: number;
}

export interface RegistrationFieldValue {
  formFieldId?: string | null;
  fieldLabel: string;
  fieldKey: string;
  fieldValue: string;
}

export interface Registration {
  id: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  referenceNumber: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  status: RegistrationStatus;
  registeredAt: string;
  isPaymentPending: boolean;
  notice?: string | null;
  tickets: RegistrationTicket[];
  fieldValues: RegistrationFieldValue[];
}

export interface PublicEventDetail {
  event: EventItem;
  organizationLogoUrl?: string | null;
  organizationDescription?: string | null;
  landingPage: EventLandingPage;
  formFields: FormField[];
  ticketCategories: TicketCategory[];
  remainingEventCapacity: number;
  canRegister: boolean;
  registrationClosedReason?: string | null;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface DailyTrendPoint {
  date: string;
  registrations: number;
  ticketsSold: number;
}

export interface DashboardSummary {
  totalEvents: number;
  publishedEvents: number;
  draftEvents: number;
  totalRegistrations: number;
  totalTicketsSold: number;
  upcomingEvents: EventItem[];
  pastEvents: EventItem[];
  recentRegistrations: Registration[];
  registrationTrend: DailyTrendPoint[];
}

export interface ReportsOverview {
  totalRegistrations: number;
  totalTicketsSold: number;
  totalAvailableTickets: number;
  eventWiseRegistrations: {
    eventId: string;
    eventTitle: string;
    eventSlug: string;
    totalRegistrations: number;
    confirmedRegistrations: number;
    pendingPaymentRegistrations: number;
    cancelledRegistrations: number;
    maximumCapacity: number;
    ticketsSold: number;
    ticketsRemaining: number;
  }[];
  ticketCategorySales: {
    ticketCategoryId: string;
    eventId: string;
    eventTitle: string;
    ticketName: string;
    price: number;
    totalQuantity: number;
    soldQuantity: number;
    remainingQuantity: number;
  }[];
  registrationTrends: DailyTrendPoint[];
}

export interface AdminOverview {
  totalOrganizations: number;
  activeOrganizations: number;
  totalEvents: number;
  publishedEvents: number;
  totalRegistrations: number;
}

export interface AdminOrganization {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  eventCount: number;
  totalRegistrations: number;
  createdAt: string;
}

export interface AdminEvent {
  id: string;
  organizationId: string;
  organizationName: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  registrationCount: number;
  startDate: string;
}
