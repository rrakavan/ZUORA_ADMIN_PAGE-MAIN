import { NavLink } from "react-router-dom";
import { LayoutDashboard, CreditCard, Receipt, Wallet, User } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { useBootstrapData, useContactData } from "@/hooks/useBootstrapData";

const menuItems = [
  { title: "Overview", url: "/dashboard", icon: LayoutDashboard },
  { title: "My Subscription", url: "/subscription", icon: CreditCard },
  { title: "Billing & Invoices", url: "/billing", icon: Receipt },
  { title: "Payment Methods", url: "/payment", icon: Wallet },
  { title: "Account Settings", url: "/settings", icon: User },
];

export function AppSidebar() {
  // Fetch bootstrap data to get account BillToId
  const { bootstrapData } = useBootstrapData();
  
  // Fetch contact data using BillToId
  const { data: contactData } = useContactData(bootstrapData?.account?.BillToId);
  
  // Extract firstName from contact data
  const firstName = contactData?.firstName;
  
  // Determine display text with fallbacks
  const welcomeText = firstName 
    ? `Welcome, ${firstName}`
    : bootstrapData?.account?.BillToId 
      ? "Welcome" // Contact is loading or not available yet
      : "My Portal"; // Fallback if no account data
  
  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center">
            <span className="text-sm font-bold text-white">Z</span>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-sidebar-foreground">{welcomeText}</h2>
            <p className="text-xs text-muted-foreground">Subscription Manager</p>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      className={({ isActive }) =>
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                          : "hover:bg-sidebar-accent/50"
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
