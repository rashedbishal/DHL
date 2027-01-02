import { Link } from '@inertiajs/react';
import {
    Briefcase,
    ClipboardCheck,
    ExternalLink,
    FileText,
    FolderKanban,
    GalleryHorizontal,
    Images,
    Inbox,
    Info,
    LayoutGrid,
    Megaphone,
    MessageSquareQuote,
    Newspaper,
    Scale,
    Search,
    Settings2,
    Sparkles,
    Tags,
    TrendingUp,
    UserRound,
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
import applications from '@/routes/admin/applications';
import careerSettings from '@/routes/admin/career-settings';
import carousel from '@/routes/admin/carousel';
import dataGaps from '@/routes/admin/data-gaps';
import directors from '@/routes/admin/directors';
import directorsPage from '@/routes/admin/directors-page';
import enquiries from '@/routes/admin/enquiries';
import facilities from '@/routes/admin/facilities';
import gallery from '@/routes/admin/gallery';
import jobs from '@/routes/admin/jobs';
import legalPages from '@/routes/admin/legal-pages';
import mediaCoverage from '@/routes/admin/media-coverage';
import pageContent from '@/routes/admin/page-content';
import popup from '@/routes/admin/popup';
import projects from '@/routes/admin/projects';
import servicesPage from '@/routes/admin/services-page';
import settings from '@/routes/admin/settings';
import tags from '@/routes/admin/tags';
import testimonials from '@/routes/admin/testimonials';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const overview: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
            exact: true,
        },
        { title: 'Enquiries', href: enquiries.index(), icon: Inbox },
        { title: 'To confirm', href: dataGaps.index(), icon: ClipboardCheck },
    ];

    const listings: NavItem[] = [
        { title: 'Projects', href: projects.index(), icon: FolderKanban },
        { title: 'Facilities', href: facilities.index(), icon: Sparkles },
        { title: 'Tags', href: tags.index(), icon: Tags },
    ];

    const content: NavItem[] = [
        {
            title: 'Home carousel',
            href: carousel.index(),
            icon: GalleryHorizontal,
        },
        {
            title: 'Media coverage',
            href: mediaCoverage.index(),
            icon: Newspaper,
        },
        { title: 'Gallery', href: gallery.index(), icon: Images },
        {
            title: 'Testimonials',
            href: testimonials.index(),
            icon: MessageSquareQuote,
        },
        { title: 'Pop-up', href: popup.edit(), icon: Megaphone },
    ];

    const pages: NavItem[] = [
        {
            title: 'Home page',
            href: pageContent.edit('home_about'),
            icon: FileText,
        },
        {
            title: 'About page',
            href: pageContent.edit('about_page'),
            icon: Info,
        },
        {
            title: 'Statistics',
            href: pageContent.edit('company_stats'),
            icon: TrendingUp,
        },
        { title: 'Services page', href: servicesPage.edit(), icon: Wrench },
        { title: 'Directors', href: directors.index(), icon: UserRound },
        {
            title: 'Directors page text',
            href: directorsPage.edit(),
            icon: FileText,
        },
        { title: 'Legal pages', href: legalPages.index(), icon: Scale },
        { title: 'SEO', href: pageContent.edit('seo'), icon: Search },
    ];

    const career: NavItem[] = [
        { title: 'Career page', href: careerSettings.edit(), icon: FileText },
        { title: 'Job posts', href: jobs.index(), icon: Briefcase },
        { title: 'Applications', href: applications.index(), icon: Inbox },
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
                <NavMain label="Content" items={content} />
                <NavMain label="Pages" items={pages} />
                <NavMain label="Career" items={career} />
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
