import { Link } from '@inertiajs/react';
import {
    ExternalLink,
    FolderKanban,
    LayoutGrid,
    Settings2,
    Sparkles,
    Tags,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard, home } from '@/routes';
import facilities from '@/routes/admin/facilities';
import projects from '@/routes/admin/projects';
import settings from '@/routes/admin/settings';
import tags from '@/routes/admin/tags';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const overview: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
            exact: true,
        },
    ];

    const listings: NavItem[] = [
        { title: 'Projects', href: projects.index(), icon: FolderKanban },
        { title: 'Facilities', href: facilities.index(), icon: Sparkles },
        { title: 'Tags', href: tags.index(), icon: Tags },
    ];

    const site: NavItem[] = [
        { title: 'Settings', href: settings.edit(), icon: Settings2 },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain label="Overview" items={overview} />
                <NavMain label="Listings" items={listings} />
                <NavMain label="Website" items={site} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter
                    items={[
                        {
                            title: 'View website',
                            href: home(),
                            icon: ExternalLink,
                        },
                    ]}
                    className="mt-auto"
                />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
