export interface BusinessContext {
    id: string;
    name: string;
    phone: string;
    services: Service[];
    operating_hours: OperatingHours;
    timezone: string;
}
export interface Service {
    id: string;
    name: string;
    price: number;
    duration_minutes: number;
    description?: string;
}
export interface OperatingHours {
    [key: string]: {
        open: string;
        close: string;
    } | null;
}
export interface Customer {
    id: string;
    whatsapp_id: string;
    name?: string;
    preferences?: CustomerPreferences;
}
export interface CustomerPreferences {
    preferred_barber?: string;
    preferred_service?: string;
    preferred_times?: string[];
}
//# sourceMappingURL=conversation.d.ts.map