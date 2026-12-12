import { ContactSection } from '@/components/site/sections/contact';

export default function Contact({ map }: { map: string | null }) {
    return (
        <ContactSection
            headingAs="h1"
            isFirst
            data={{
                eyebrow: 'Contact',
                heading: 'Get in touch',
                body: 'Send us a message or give us a call.',
                show_form: true,
                show_details: true,
                map_embed_url: map,
            }}
        />
    );
}
