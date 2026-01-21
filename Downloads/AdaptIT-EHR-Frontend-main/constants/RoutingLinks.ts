// constants/RoutingLinks.ts
export type NavIconBundle =
  | "Ionicons"
  | "MaterialIcons"
  | "MaterialCommunityIcons"
  | "FontAwesome5"
  | "FontAwesome6";

export type NavItem = {
  key: string;
  link?: string;                 // not present when submenu exists
  iconBundle: NavIconBundle;
  iconName: string;
  allowedRoles?: string[];
  submenu?: NavItem[];
  isVisible?: boolean;
};

export default function RoutingLinks(): NavItem[] {
  return [
    { key: "Dashboard", link: "/(tabs)", iconBundle: "MaterialCommunityIcons", iconName: "gauge" },
    { key: "Appointments", link: "/(tabs)/appointments", iconBundle: "FontAwesome5", iconName: "calendar-week" },

    {
      key: "Encounters",
      iconBundle: "FontAwesome5",
      iconName: "calendar-day",
      submenu: [
        { key: "Encounters List", link: "/(tabs)/encounters", iconBundle: "Ionicons", iconName: "document-text-outline" },
        { key: "Encounter Templates", link: "/(tabs)/encounter-templates", iconBundle: "Ionicons", iconName: "newspaper-outline" },
      ],
    },

    { key: "Patients", link: "/(tabs)/patients", iconBundle: "Ionicons", iconName: "people-sharp" },
    { key: "Doctors", link: "/(tabs)/doctors", iconBundle: "FontAwesome6", iconName: "user-doctor" },
    { key: "Receptionist", link: "/(tabs)/receptionist", iconBundle: "FontAwesome6", iconName: "user-tie" },
    { key: "Services", link: "/(tabs)/services", iconBundle: "FontAwesome6", iconName: "briefcase-medical" },
    { key: "Doctor Sessions", link: "/(tabs)/doctor-sessions", iconBundle: "Ionicons", iconName: "calendar" },
    { key: "Taxes", link: "/(tabs)/taxes", iconBundle: "FontAwesome6", iconName: "money-bill-1" },
    { key: "Billing records", link: "/(tabs)/billing-records", iconBundle: "FontAwesome5", iconName: "file-invoice" },
    { key: "Reports", link: "/(tabs)/reports", iconBundle: "FontAwesome5", iconName: "file-contract" },

    {
      key: "Settings",
      iconBundle: "Ionicons",
      iconName: "settings-outline",
      submenu: [
        { key: "Holidays", link: "/(tabs)/holidays", iconBundle: "FontAwesome6", iconName: "house-chimney" },
        { key: "Doctor Sessions", link: "/(tabs)/doctor-sessions", iconBundle: "Ionicons", iconName: "calendar" },
        { key: "Telemed", link: "/(tabs)/telemed", iconBundle: "FontAwesome5", iconName: "video" },
        { key: "Listings", link: "/(tabs)/listings", iconBundle: "FontAwesome5", iconName: "list-alt" },
        { key: "Google Calendar Integration", link: "/(tabs)/google-calendar-integration", iconBundle: "FontAwesome6", iconName: "calendar-day" },
        { key: "Google Meet Integration", link: "/(tabs)/google-meet-integration", iconBundle: "FontAwesome5", iconName: "video" },
      ],
    },

    { key: "Store", link: "/(tabs)/store", iconBundle: "MaterialIcons", iconName: "store" },
  ];
}
