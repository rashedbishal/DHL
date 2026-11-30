import { Link, usePage } from '@inertiajs/react';
import {
    Building2,
    CircleHelp,
    ExternalLink,
    FileText,
    FolderKanban,
    Image,
    Images,
    Inbox,
    LayoutGrid,
    Link2,
    MapPin,
    Menu,
    MessageSquareQuote,
    Newspaper,
    Settings2,
    Share2,
    ShieldCheck,
    Sparkles,
    Tags,
    Users,
    Video,
    Wrench,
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
import admins from '@/routes/admin/admins';
import amenities from '@/routes/admin/amenities';
import blogCategories from '@/routes/admin/blog-categories';
import faqs from '@/routes/admin/faqs';
import galleries from '@/routes/admin/galleries';
import inquiries from '@/routes/admin/inquiries';
import locations from '@/routes/admin/locations';
import media from '@/routes/admin/media';
import menus from '@/routes/admin/menus';
import pages from '@/routes/admin/pages';
import posts from '@/routes/admin/posts';
import projects from '@/routes/admin/projects';
import properties from '@/routes/admin/properties';
import propertyTypes from '@/routes/admin/property-types';
import redirects from '@/routes/admin/redirects';
import services from '@/routes/admin/services';
import settings from '@/routes/admin/settings';
import socialLinks from '@/routes/admin/social-links';
import teamMembers from '@/routes/admin/team-members';
import testimonials from '@/routes/admin/testimonials';
import videos from '@/routes/admin/videos';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { auth, admin } = usePage().props;
    const unread = admin?.unread_inquiries ?? 0;

    const overview: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
            exact: true,
        },
        {
            title: 'Enquiries',
            href: inquiries.index(),
            icon: Inbox,
            badge: unread > 0 ? unread : null,
        },
    ];

    const listings: NavItem[] = [
        { title: 'Properties', href: properties.index(), icon: Building2 },
        { title: 'Projects', href: projects.index(), icon: FolderKanban },
        { title: 'Property types', href: propertyTypes.index(), icon: Tags },
        { title: 'Locations', href: locations.index(), icon: MapPin },
        { title: 'Amenities', href: amenities.index(), icon: Sparkles },
    ];

    const content: NavItem[] = [
        { title: 'Pages', href: pages.index(), icon: FileText },
        { title: 'Services', href: services.index(), icon: Wrench },
        { title: 'Blog', href: posts.index(), icon: Newspaper },
        { title: 'Blog categories', href: blogCategories.index(), icon: Tags },
        {
            title: 'Testimonials',
            href: testimonials.index(),
            icon: MessageSquareQuote,
        },
        { title: 'Team', href: teamMembers.index(), icon: Users },
        { title: 'FAQ', href: faqs.index(), icon: CircleHelp },
        { title: 'Galleries', href: galleries.index(), icon: Images },
        { title: 'Videos', href: videos.index(), icon: Video },
        { title: 'Media library', href: media.index(), icon: Image },
    ];

    const site: NavItem[] = [
        { title: 'Navigation', href: menus.index(), icon: Menu },
        { title: 'Social links', href: socialLinks.index(), icon: Share2 },
        { title: 'Settings', href: settings.edit(), icon: Settings2 },
        { title: 'Redirects', href: redirects.index(), icon: Link2 },
    ];

    // Visibility only; the server independently enforces Mother Admin access.
    const administration: NavItem[] = auth.user?.is_mother_admin
        ? [{ title: 'Administrators', href: admins.index(), icon: ShieldCheck }]
        : [];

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
                <NavMain label="Content" items={content} />
                <NavMain label="Website" items={site} />
                {administration.length > 0 && (
                    <NavMain label="Administration" items={administration} />
                )}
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
